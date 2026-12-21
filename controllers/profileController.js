const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');
const { body, matchedData, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');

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
			const hashedPassword = await bcrypt.hash(password, 10);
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

module.exports = { postProfile };
