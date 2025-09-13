const express = require('express')
const app = express()
const cors = require('cors')
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
require('dotenv').config()

mongoose.connect(process.env.MONGO_URI);

app.use(cors())
app.use(express.static('public'))
app.use(bodyParser.urlencoded({ extended: true }))
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

// define the schemas
const exerciseSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  date: { type: Date, default: new Date() }
});
const Exercise = mongoose.model('Exercise', exerciseSchema);

const userSchema = new mongoose.Schema({
  username: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);


app.post('/api/users', async (req, res) => {

  let userObj = new User({ username: req.body.username });

  try {
    const user = await userObj.save();
    res.json(user)
  } catch (err) {
    console.error(err.message);
  }

});

app.get('/api/users', async (req, res) => {

  try {
    const users = await User.find({});
    res.json(users);
  } catch (err) {
    console.error(err.message);
  }

});

app.post('/api/users/:_id/exercises', async (req, res) => {
  const id = req.params._id;

  const { description, duration, date } = req.body;

  try {
    const user = await User.findById(id);

    if (!user) return res.json({ error: 'Could not find user' });

    const exerciseObj = new Exercise({
      userId: id,
      description,
      duration: duration
    });

    if (date) {
      exerciseObj.date = date;
    }

    const exercise = await exerciseObj.save();

    res.json({
      _id: user._id,
      username: user.username,
      date: exercise.date.toDateString(),
      duration: exercise.duration,
      description: exercise.description
    });

  } catch (err) {
    console.error(err);
    res.send('Error saving exercise');
  }

});

app.get('/api/users/:_id/logs', async (req, res) => {
  const { from, to, limit } = req.query;
  const id = req.params._id;
  
  try {
    const user = await User.findById(id);
    if (!user) return res.json({ error: 'Could not find user'});

    const dateObj = {}

    if (from) {
      dateObj['$gte'] = new Date(from);
    }

    if (to) {
      dateObj['$lte'] = new Date(to);
    }

    const filter = { userId: id }

    if (from || to) {
      filter.date = dateObj;
    }

    const exercises = await Exercise.find(filter).limit(+limit ?? 500);

    const log = exercises.map(e => ({
      description: e.description,
      duration: e.duration,
      date: e.date.toDateString()
    }))

    res.json({
      _id: user._id,
      username: user.username,
      count: exercises.length,
      log
    })

  } catch (err) {
    console.error(err)
  }
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
