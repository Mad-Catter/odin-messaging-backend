const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');
const { body, matchedData, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');

const postSession = [
	[
		body('username').isLength({ min: 1 }).withMessage('Invalid username length.'),
		body('password').isLength({ min: 1 }).withMessage('Invalid password length.'),
	],
	async (req, res) => {
		try {
			const errors = validationResult(req);
			if (!errors.isEmpty()) {
				return res.status(400).json({ message: 'Failed to login', errors });
			}
			const { username, password } = matchedData(req);
			const profile = await prisma.profile.findUnique({
				where: { username },
			});
			if (!profile) {
				return res.status(400).json({ message: 'Invalid username or password' });
			}
			const match = await bcrypt.compare(password, profile.password);
			if (!match) {
				return res.status(400).json({ message: 'Invalid username or password' });
			}
			delete profile.password;
			jwt.sign(profile, process.env.JWT_SECRET, (error, token) => {
				return res.status(200).json({ token });
			});
		} catch (error) {
			console.log(error);
			res.status(500).json({ message: 'An error has occured.' });
		}
	},
];

module.exports = { postSession };
