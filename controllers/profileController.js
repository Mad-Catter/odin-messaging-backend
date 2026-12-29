const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');
const { body, matchedData, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024 },
});
cloudinary.config({
	secure: true,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_SECRET_KEY,
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
});

const newProfileValidation = [
	body('username')
		.trim()
		.custom(async (username) => {
			const match = await prisma.profile.findUnique({
				where: {
					username,
				},
			});
			if (match) {
				throw new Error('Username already taken.');
			}
		})
		.withMessage('Username already taken.'),
	body('password').trim().isLength({ min: 1 }).withMessage('Invalid password.'),
	body('confirmPassword')
		.trim()
		.custom((confirmPassword, { req }) => confirmPassword === req.body.password.trim())
		.withMessage('Password and confirm password do not match.'),
];
const postProfile = [
	newProfileValidation,
	async (req, res) => {
		try {
			const errors = validationResult(req);
			if (!errors.isEmpty()) {
				return res.status(400).json({ message: 'Could not create account', errors });
			}

			const { username, password } = matchedData(req);
			// The tests create a large amount of temporary accounts and this hashing step takes awhile.
			const hashAmount = process.env.NODE_ENV !== 'test' ? 10 : 2;
			const hashedPassword = await bcrypt.hash(password, hashAmount);
			const newProfile = await prisma.profile.create({
				data: {
					username,
					password: hashedPassword,
					lastOnline: new Date(),
				},
			});
			delete newProfile.password;
			jwt.sign(newProfile, process.env.JWT_SECRET, (error, token) => {
				return res.status(200).json({ token });
			});
		} catch (error) {
			console.error(error);
			res.status(500).json({ message: 'An error has occured.' });
		}
	},
];

const getProfile = async (req, res) => {
	const { profileId } = req.params;
	try {
		const profile = await prisma.profile.findFirst({
			where: {
				id: Number(profileId),
			},
		});
		delete profile.password;
		res.status(200).json({ profile });
	} catch (error) {
		res.status(404).json({ message: 'Could not find profile' });
	}
};
const getOnline = async (req, res) => {
	// We are considering online status to be anyone active within the last 10 minutes
	const onlineList = await prisma.profile.findMany({
		where: {
			lastOnline: {
				gte: new Date(Date.now() - 10 * 60 * 1000),
			},
		},
		select: {
			id: true,
			username: true,
		},
	});
	res.status(200).json({ onlineList });
};
const HSL_REGEX = /^hsl\(\s*(360|3[0-5]\d|[12]\d\d|[1-9]?\d)\s*,\s*(100|[1-9]?\d)%\s*,\s*(100|[1-9]?\d)%\s*\)$/;
const putProfile = [
	upload.single('avatar'),
	[
		body('desc').trim().isLength({ max: 300 }).optional(),
		body('avatar').optional(),
		body('backgroundColor')
			.optional()
			.custom((value) => {
				if (typeof value !== 'string' || !HSL_REGEX.test(value)) {
					throw new Error('backgroundColor must be in hsl form.');
				}
				return true;
			}),
	],
	async (req, res) => {
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res.status(400).json({ message: 'Could not update profile', errors });
		}
		const { desc, backgroundColor } = matchedData(req);
		let pictureURL;
		try {
			if (req.file) {
				const cloudResponse = await new Promise((resolve, reject) => {
					cloudinary.uploader
						.upload_stream(
							{
								resource_type: 'image',
								public_id: `odin-messaging-app/${process.env.NODE_ENV === 'test' ? 'test' : 'real'}/user_${req.user.id}`,
								asset_folder: `odin-messaging-app/${process.env.NODE_ENV === 'test' ? 'test' : 'real'}`,
								overwrite: true,
								invalidate: true,
								allowed_formats: ['jpg', 'png', 'webp'],
							},
							(error, result) => {
								if (error) return reject(error);
								resolve(result);
							},
						)
						.end(req.file.buffer);
				});
				pictureURL = cloudResponse.secure_url;
			}
		} catch (error) {
			console.error(error);
			return res.status(502).json({ message: 'Could not upload profile picture.' });
		}
		const profile = await prisma.profile.update({
			where: {
				id: req.user.id,
			},
			data: {
				desc,
				backgroundColor,
				pictureURL,
			},
		});
		delete profile.password;
		res.status(200).json({ profile });
	},
];

const deleteProfile = async (req, res) => {
	try {
		const profile = await prisma.profile.delete({
			where: {
				id: Number(req.user.id),
			},
		});
		if (profile.pictureURL) {
			try {
				await cloudinary.uploader.destroy(
					`odin-messaging-app/${process.env.NODE_ENV === 'test' ? 'test' : 'real'}/user_${req.user.id}`,
					{ invalidate: true },
				);
			} catch (error) {
				console.error(error);
			}
		}
		res.status(200).json({ message: 'Profile deleted.' });
	} catch (error) {
		console.error(error);
		res.status(400).json({ message: 'Could not delete profile' });
	}
};

module.exports = { postProfile, getProfile, getOnline, putProfile, deleteProfile };
