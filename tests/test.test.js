const express = require('express');
const request = require('supertest');
const prisma = require('../lib/prisma');
const jwt = require('jsonwebtoken');
const { jwtDecode } = require('jwt-decode');

const path = require('path');
const testImage = path.resolve(__dirname, './test-image.jpg');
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

describe('profile creation and session tests', () => {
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
describe('Main app test', () => {
	let profile1Token;
	let profile2Token;
	let profile3Token;
	let profile1;
	let profile2;
	let profile3;
	beforeEach(async () => {
		const response = await request(app).post('/profile').type('form').send({
			username: 'TestingUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile1Token = response.body.token;
		profile1 = jwt.verify(profile1Token, process.env.JWT_SECRET);
		const response2 = await request(app).post('/profile').type('form').send({
			username: 'TestingSecondUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile2Token = response2.body.token;
		profile2 = jwt.verify(profile2Token, process.env.JWT_SECRET);
		const response3 = await request(app).post('/profile').type('form').send({
			username: 'TestingThirdUsername',
			password: 'TestingPassword',
			confirmPassword: 'TestingPassword',
		});
		profile3Token = response3.body.token;
		profile3 = jwt.verify(profile3Token, process.env.JWT_SECRET);
	});
	describe('conversation tests', () => {
		test('creating a conversation with one person creates two chat participants tied to active profiles', async () => {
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
			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.send({ recipients: [profile2.id] });

			expect(response.status).toBe(400);
		});
		test('Last online updates each request', async () => {
			await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [profile2.id] });

			const profile1After = await prisma.profile.findFirst({
				where: {
					id: profile1.id,
				},
			});
			expect(profile1After.lastOnline.getTime()).toBeGreaterThan(new Date(profile1.lastOnline).getTime());
		});
	});

	describe('messaging tests and chat participant tests', () => {
		let conversation;
		beforeEach(async () => {
			const response = await request(app)
				.post('/conversation')
				.set('Content-type', 'application/json')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({ recipients: [profile2.id, profile3.id] });
			conversation = response.body.conversation;
		});
		describe('messaging tests', () => {
			test('Sending a message to a conversation you are in returns a 200', async () => {
				const response = await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `Hello I'm a message!` });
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
					.send({ content: `Hello I'm a message!` });

				expect(response.status).toBe(401);
			});
			test('Sending a message to a conversation you are in updates the particpants read status', async () => {
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `Hello I'm a message!` });

				const participants = await prisma.conversation.findFirst({
					where: {
						id: conversation.id,
					},
					include: {
						chatParticipants: true,
					},
				});
				for (const participant of participants.chatParticipants) {
					if (participant.profileId === profile1.id) {
						expect(participant.unread).toBe(0);
					} else {
						expect(participant.unread).toBe(1);
					}
				}
			});
			test('Deleting a message works properly, and does not allow non authors to delete a message', async () => {
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `I was written by profile1!` });
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile2Token}`)
					.send({ content: `I was written by profile 2!` });
				const response = await request(app)
					.get(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				const messageByP1 = response.body.chatParticipant.conversation.messages[1];
				const messageByP2 = response.body.chatParticipant.conversation.messages[0];
				const response2 = await request(app)
					.delete(`/conversation/${conversation.id}/${messageByP1.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				expect(response2.status).toBe(200);
				const response3 = await request(app)
					.delete(`/conversation/${conversation.id}/${messageByP2.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				expect(response3.status).toBe(401);
			});
		});

		describe('chatParticipant tests', () => {
			test('Messages are successfully retrieved through a chat participant', async () => {
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `Hello I'm a message!` });
				const response = await request(app)
					.get(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				expect(response.status).toBe(200);
				expect(response.body.chatParticipant.conversation.messages[0].content).toBe("Hello I'm a message!");
			});
			test('Unread messages are properly updated upon retrival of chat participant', async () => {
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `Hello I'm a message!` });
				await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `Hello I'm a another message!` });

				const beforeGetParticipant = await prisma.chatParticipant.findFirst({
					where: {
						AND: [
							{ profileId: profile2.id },
							{
								conversation: {
									id: Number(conversation.id),
								},
							},
						],
					},
				});
				expect(beforeGetParticipant.unread).toBe(2);
				const response = await request(app)
					.get(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile2Token}`);
				const afterGetParticipant = await prisma.chatParticipant.findFirst({
					where: {
						AND: [
							{ profileId: profile2.id },
							{
								conversation: {
									id: Number(conversation.id),
								},
							},
						],
					},
				});
				expect(afterGetParticipant.unread).toBe(0);
			});
			test('Chat participant takes the correct amount of messages on first and second retrivals', async () => {
				const messages = [];
				for (let i = 0; i < 55; i++) {
					messages.push({ conversationId: conversation.id, profileId: profile1.id, content: `I'm message ${i}` });
				}
				await prisma.message.createMany({
					data: messages,
				});
				const response = await request(app)
					.get(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile2Token}`);
				expect(response.status).toBe(200);
				expect(response.body.chatParticipant.conversation.messages.length).toBe(50);
				const response2 = await request(app)
					.get(`/conversation/${conversation.id}?skip=1`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile2Token}`);
				expect(response2.status).toBe(200);
				expect(response2.body.chatParticipant.conversation.messages.length).toBe(5);
			});
			test('List of chat particpants retrieves successfully', async () => {
				await request(app)
					.post('/conversation')
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ recipients: [profile2.id, profile3.id] });
				await request(app)
					.post('/conversation')
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ recipients: [profile2.id] });
				await request(app)
					.post('/conversation')
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ recipients: [profile3.id] });
				const response = await request(app)
					.get(`/conversation/list`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				expect(response.status).toBe(200);
				// There is one conversation already in the before each
				expect(response.body.participantList.length).toBe(4);
			});
			test('Chat participant gets deleted properly and if all char participants are deleted, the conversation deletes itself', async () => {
				const response = await request(app)
					.delete(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`);
				expect(response.status).toBe(200);
				const response2 = await request(app)
					.post(`/conversation/${conversation.id}/`)
					.set('Content-type', 'application/json')
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile1Token}`)
					.send({ content: `I shouldnt be posted!` });
				expect(response2.status).toBe(401);
				await request(app)
					.delete(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile2Token}`);
				await request(app)
					.delete(`/conversation/${conversation.id}`)
					.set('accept', 'application/json')
					.set('Authorization', `Bearer ${profile3Token}`);
				const conversationCheck = await prisma.conversation.findFirst({ where: { id: Number(conversation.id) } });
				expect(conversationCheck).toBe(null);
			});
		});
	});
	describe('Profile retrival and updating tests', () => {
		test('Single user profile retrieved', async () => {
			const response = await request(app)
				.get(`/profile/${profile1.id}`)
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`);
			expect(response.status).toBe(200);
			expect(response.body.profile.id).toBe(profile1.id);
			expect(response.body.profile.password).toBe(undefined);
		});
		test('Online status retrieves 2 profiles when one profiles last online is set 20 minutes ago', async () => {
			await prisma.profile.update({
				where: {
					id: profile3.id,
				},
				data: {
					lastOnline: new Date(Date.now() - 20 * 60 * 1000),
				},
			});
			const response = await request(app)
				.get(`/profile/online`)
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`);
			expect(response.status).toBe(200);
			expect(response.body.onlineList.length).toBe(2);
			expect(response.body.onlineList.some((profile) => profile.id === profile3.id)).toBe(false);
		});
		test('Profile description updates properly', async () => {
			const response = await request(app)
				.put('/profile')
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({
					desc: 'This is a short description of my own profile!',
				});

			expect(response.status).toBe(200);
			expect(response.body.profile.desc).toBe('This is a short description of my own profile!');
			expect(response.body.profile.password).toBe(undefined);
		});
		// This is skipped to avoid picture uploads using up the limits on the api credits.  The functions being tested need to be mocked to avoid this.
		test.skip('Profile picture and background color updates properly', async () => {
			const response = await request(app)
				.put('/profile')
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.field('backgroundColor', 'hsl(50,50%,50%)')
				.attach('avatar', testImage);

			expect(response.status).toBe(200);
			expect(response.body.profile.desc).toBe(null);
			expect(response.body.profile.pictureURL).not.toBe(null);
			expect(response.body.profile.backgroundColor).toBe('hsl(50,50%,50%)');

			const response2 = await request(app)
				.put('/profile')
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`)
				.send({
					desc: 'This is a short description of my own profile!',
				});
			expect(response2.body.profile.pictureURL).toBe(response.body.profile.pictureURL);
		});
		test('Profile gets deleted properly and token no longer works once deleted', async () => {
			const response = await request(app)
				.delete('/profile')
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`);
			expect(response.status).toBe(200);
			const response2 = await request(app)
				.get('/profile/online')
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile1Token}`);
			expect(response2.status).toBe(400);
			expect(response2.body.message).toBe('Could not verify user.');
			const response3 = await request(app)
				.get(`/profile/${profile1.id}`)
				.type('form')
				.set('accept', 'application/json')
				.set('Authorization', `Bearer ${profile2Token}`);
			expect(response3.status).toBe(404);
		});
	});
});
afterAll(async () => {
	await prisma.$disconnect();
});
