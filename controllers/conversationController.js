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

const getConversation = async (req, res) => {
	const { conversationId } = req.params;
	const skip = req.query.skip ? req.query.skip * 50 : 0;
	try {
		const chatParticipant = await prisma.chatParticipant.findFirst({
			where: {
				AND: [
					{ profileId: req.user.id },
					{
						conversation: {
							id: Number(conversationId),
						},
					},
				],
			},
			include: {
				conversation: {
					include: {
						messages: {
							take: 50,
							skip,
							orderBy: { timestamp: 'desc' },
						},
					},
				},
			},
		});
		await prisma.chatParticipant.update({
			where: { id: chatParticipant.id },
			data: {
				unread: 0,
				lastAccessed: new Date(),
			},
		});
		res.status(200).json({ chatParticipant });
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: 'Could not retrieve conversation' });
	}
};

const getList = async (req, res) => {
	const skip = req.query.skip ? req.query.skip * 50 : 0;

	const list = await prisma.chatParticipant.findMany({
		where: { profileId: req.user.id },
		orderBy: { lastMessaged: 'desc' },
		take: 50,
		skip,
	});
	res.status(200).json({ participantList: list });
};

const deleteMessage = async (req, res) => {
	const { messageId } = req.params;
	try {
		const message = await prisma.message.findFirst({
			where: {
				id: Number(messageId),
			},
		});
		if (!message) {
			return res.status(404).json({ message: 'Could not find message.' });
		}
		if (message.profileId !== req.user.id) {
			return res.status(401).json({ message: 'Request is not from message author.' });
		}
		await prisma.message.delete({
			where: {
				id: Number(messageId),
			},
		});
		return res.status(200).json({ message: 'Successfully deleted message.' });
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: 'An error occured when deleting this message.' });
	}
};

const deleteConversation = async (req, res) => {
	const { conversationId } = req.params;
	try {
		const conversation = await prisma.conversation.findFirst({
			where: {
				id: Number(conversationId),
			},
			include: {
				chatParticipants: true,
			},
		});
		const chatParticipant = conversation.chatParticipants.find(
			(participant) => participant.profileId === Number(req.user.id),
		);
		if (!chatParticipant) {
			return res.status(401).json({ message: 'User not a part of this conversation.' });
		}
		if (conversation.chatParticipants.length === 1) {
			await prisma.conversation.delete({
				where: {
					id: Number(conversationId),
				},
			});
		} else {
			await prisma.chatParticipant.delete({
				where: {
					id: chatParticipant.id,
				},
			});
		}
		return res.status(200).json({ message: 'Removed from conversation' });
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: 'An error occured.' });
	}
};

module.exports = { postConversation, postMessage, getConversation, getList, deleteConversation, deleteMessage };
