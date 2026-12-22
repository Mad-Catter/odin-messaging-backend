const prisma = require('../lib/prisma');
const jwt = require('jsonwebtoken');
const { matchedData, verifyResults, body } = require('express-validator');

const postConversation = async (req, res) => {
	const { recipients } = req.body;
	recipients.push(req.user.id);
	try {
		const conversation = await prisma.conversation.create({
			data: {
				chatParticipants: {
					create: recipients.map((recipientId) => ({
						profileId: recipientId,
					})),
				},
			},
			include: {
				chatParticipants: true,
			},
		});
		res.status(200).json({ conversation });
	} catch (error) {
		res.status(500).json({ message: 'Server error: Could not make conversation' });
	}
};

const postMessage = [
	body('content').trim(),
	async (req, res) => {
		try {
			const { content } = matchedData(req);
			const { conversationId } = req.body;
			const conversation = await prisma.conversation.findFirst({
				where: {
					id: conversationId,
				},
				include: {
					chatParticipants: true,
				},
			});
			if (!conversation.chatParticipants.some((participant) => participant.profileId === req.user.id)) {
				return res.status(401).json({ message: 'User not member of this conversation.' });
			}
			const message = await prisma.message.create({
				data: {
					content,
					conversationId: conversation.id,
					profileId: req.user.id,
				},
				include: {
					conversation: true,
				},
			});
			await prisma.chatParticipant.updateMany({
				// We filter out the sending user from the chat participants.
				where: {
					id: { in: conversation.chatParticipants.filter((p) => p.profileId !== req.user.id).map((p) => p.id) },
				},
				data: {
					unread: { increment: 1 },
				},
			});
			res.status(200).json({ message });
		} catch (error) {
			console.error(error);
			return res.status(500).json({ message: 'Could not send message' });
		}
	},
];

module.exports = { postConversation, postMessage };
