const express = require('express');
const PORT = process.env.PORT;
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.listen(PORT, () => {
	console.log('listening on port: ' + PORT);
});
