const express = require('express');
const request = require('supertest');
const prisma = require('../lib/prisma');
const jwt = require('jsonwebtoken');
const { jwtDecode } = require('jwt-decode');

const profileRouter = require('../routes/profileRouter');
const sessionRouter = require('../routes/sessionRouter');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use('/profile', profileRouter);
app.use('/session', sessionRouter);

beforeEach(async () => {
	await prisma.$transaction([prisma.profile.deleteMany()]);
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
afterAll(async () => {
	await prisma.$disconnect();
});
