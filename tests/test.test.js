const express = require('express');
const request = require('supertest');
const prisma = require('../lib/prisma');
const jwt = require('jsonwebtoken');
const { jwtDecode } = require('jwt-decode');

const verifyUser = require('../middlewares/verifyUser');
const profileRouter = require('../routes/profileRouter');
const sessionRouter = require('../routes/sessionRouter');
const conversationRouter = require('../routes/conversationRouter');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use('/session', sessionRouter);
app.use('/profile', profileRouter);
app.use(verifyUser);
app.use('/conversation', conversationRouter);

beforeEach(async () => {
	await prisma.$transaction([prisma.profile.deleteMany()]);
	await prisma.$transaction([prisma.conversation.deleteMany()]);
	await prisma.$transaction([prisma.message.deleteMany()]);
	await prisma.$transaction([prisma.chatParticipant.deleteMany()]);
});

describe('profile tests', () => {
	test('Account creation returns a jwt', async () => {
		const response = await request(app).post('/profile').type('form').send({
			username: 'TestingUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		expect(response.status).toBe(200);
		const token = jwtDecode(response.body.token);
		expect(token.username).toBe('TestingUsername');
	});
	describe('Account creation fails as excpected', () => {
		test('Sends back 400 when password and confirm password fail to match', async () => {
			const response = await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
				confirmPassword: 'Im not confirmed!',
			});
			expect(response.status).toBe(400);
		});
		test('Sends back 400 when no password', async () => {
			const response = await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				confirmPassword: 'Im not confirmed!',
			});
			expect(response.status).toBe(400);
		});
		test('Sends back 400 when creating an account with a username that already exists', async () => {
			const response = await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
				confirmPassword: 'TestingPassword',
			});
			expect(response.status).toBe(200);
			const secondResponse = await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
				confirmPassword: 'TestingPassword',
			});
			expect(secondResponse.status).toBe(400);
		});
	});
	describe('Login tests', () => {
		test('login work with proper information', async () => {
			await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
				confirmPassword: 'TestingPassword',
			});
			const response = await request(app).post('/session').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
			});
			expect(response.status).toBe(200);
			const token = jwtDecode(response.body.token);
			expect(token.username).toBe('TestingUsername');
		});
		test('login fails with improper information', async () => {
			await request(app).post('/profile').type('form').send({
				username: 'TestingUsername',
				password: 'TestingPassword',
				confirmPassword: 'TestingPassword',
			});
			const response = await request(app).post('/session').type('form').send({
				username: 'A fake username',
				password: 'TestingPassword',
			});
			expect(response.status).toBe(400);
			const secondResponse = await request(app).post('/session').type('form').send({
				username: 'TestingUsername',
				password: 'a fake password',
			});
			expect(secondResponse.status).toBe(400);
		});
	});
});
describe('chat participants, messages, and conversation tests', () => {
	let profile1Token;
	let profile2Token;
	let profile3Token;
	beforeEach(async () => {
		const response = await request(app).post('/profile').type('form').send({
			username: 'TestingUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile1Token = response.body.token;
		const response2 = await request(app).post('/profile').type('form').send({
			username: 'TestingSecondUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile2Token = response2.body.token;
		const response3 = await request(app).post('/profile').type('form').send({
			username: 'TestingThirdUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile3Token = response3.body.token;
	});
	describe('conversation tests', () => {
		test('creating a conversation with one person creates two chat participants tied to active profiles', async () => {
			const profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);
			const profile1 = jwt.verify(profile1Token, process.env.JWT_SECRET);
			const id = profile2.id;
			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [id] });

			expect(response.status).toBe(200);
			expect(response.body.conversation.chatParticipants.length).toBe(2);
			expect(
				response.body.conversation.chatParticipants.some(
					(chatParticipant) => chatParticipant.profileId === profile1.id,
				),
			).toBe(true);
			expect(
				response.body.conversation.chatParticipants.some(
					(chatParticipant) => chatParticipant.profileId === profile2.id,
				),
			).toBe(true);
		});
		test('creating a conversation with two other people creates three chat participants tied to active profiles', async () => {
			const profile1 = jwt.verify(profile1Token, process.env.JWT_SECRET);
			const profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);
			const profile3 = jwt.verify(profile3Token, process.env.JWT_SECRET);

			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [profile2.id, profile3.id] });

			expect(response.status).toBe(200);
			expect(response.body.conversation.chatParticipants.length).toBe(3);
			expect(
				response.body.conversation.chatParticipants.some(
					(chatParticipant) => chatParticipant.profileId === profile1.id,
				),
			).toBe(true);
			expect(
				response.body.conversation.chatParticipants.some(
					(chatParticipant) => chatParticipant.profileId === profile2.id,
				),
			).toBe(true);
			expect(
				response.body.conversation.chatParticipants.some(
					(chatParticipant) => chatParticipant.profileId === profile3.id,
				),
			).toBe(true);
		});
		test('creating a conversation with a non existant id returns 500', async () => {
			const id = 0;
			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [id] });

			expect(response.status).toBe(500);
		});
	});
	describe('verify user tests', () => {
		test('Attempting a conversation without attatching a token returns 400', async () => {
			const profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);

			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.send({ recipients: [profile2.id] });

			expect(response.status).toBe(400);
		});
		test('Last online updates each request', async () => {
			const profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);
			const profile1Before = jwt.verify(profile1Token, process.env.JWT_SECRET);
			await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [profile2.id] });

			const profile1After = await prisma.profile.findFirst({
				where: {
					id: profile1Before.id,
				},
			});
			expect(profile1After.lastOnline.getTime()).toBeGreaterThan(new Date(profile1Before.lastOnline).getTime());
		});
	});

	describe('messaging tests', () => {
		let conversation;
		beforeEach(async () => {
			const profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);
			const profile3 = jwt.verify(profile3Token, process.env.JWT_SECRET);

			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [profile2.id, profile3.id] });
			conversation = response.body.conversation;
		});
		test('Sending a message to a conversation you are in returns a 200', async () => {
			const response = await request(app)
				.post(`/conversation/${conversation.id}/`)
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ message: `Hello I'm a message!` });
			expect(response.status).toBe(200);
		});
		test('Sending a message to a conversation you are not a participant in returns a 401', async () => {
			const userResponse = await request(app).post('/profile').type('form').send({
				username: 'TestingFourthUsername',
				password: 'TestingPassword',
				confirmPassword: 'TestingPassword',
			});
			const token = userResponse.body.token;
			const response = await request(app)
				.post(`/conversation/${conversation.id}/`)
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${token}`)
				.send({ message: `Hello I'm a message!` });

			expect(response.status).toBe(401);
		});
		test('Sending a message to a conversation you are in updates the particpants read status', async () => {
			await request(app)
				.post(`/conversation/${conversation.id}/`)
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ message: `Hello I'm a message!` });

			const participants = await prisma.conversation.findFirst({
				where: {
					id: conversation.id,
				},
				include: {
					chatParticipants: true,
				},
			});
			const sender = jwt.verify(profile1Token, process.env.JWT_SECRET);
			for (const participant of participants.chatParticipants) {
				if (participant.profileId === sender.id) {
					expect(participant.unread).toBe(0);
				} else {
					expect(participant.unread).toBe(1);
				}
			}
		});
	});
});
afterAll(async () => {
	await prisma.$disconnect();
});
