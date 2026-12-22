const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');

const verifyUser = async (req, res, next) => {
	try {
		const authToken = req.headers.authorization.split(' ')[1];
		const decodedToken = jwt.verify(authToken, process.env.JWT_SECRET);
		req.user = decodedToken;
		await prisma.profile.update({
			data: {
				lastOnline: new Date(),
			},
			where: {
				id: req.user.id,
			},
		});
		next();
	} catch (error) {
		return res.status(400).json({ message: 'Could not verify user.' });
	}
};

module.exports = verifyUser;
