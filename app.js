const express = require('express');
const PORT = process.env.PORT;
const cors = require('cors');

const verifyUser = require('./middlewares/verifyUser');

const sessionRouter = require('./routes/sessionRouter');
const profileRouter = require('./routes/profileRouter');
const conversationRouter = require('./routes/conversationRouter');

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use('/session', sessionRouter);
app.use('/profile', profileRouter);

app.use(verifyUser);

app.use('/conversation', conversationRouter);

app.listen(PORT, () => {
	console.log('listening on port: ' + PORT);
});
