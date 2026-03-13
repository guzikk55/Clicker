const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();

mongoose.connect('mongodb://127.0.0.1:27017/clickerDB');

const PlayerSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    points: { type: Number, default: 0 },
    clickValue: { type: Number, default: 1 },
    autoClickPerSecond: { type: Number, default: 0 }
});

const Player = mongoose.model('Player', PlayerSchema);

app.set('view engine', 'ejs');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'random_key_998',
    resave: true,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

const checkAuth = (req, res, next) => {
    if (req.session.playerID) return next();
    res.redirect('/login');
};

app.get('/', (req, res) => {
    res.render('index', { user: req.session.playerID });
});

app.get('/register', (req, res) => res.render('register', { error: null }));

app.post('/register', async (req, res) => {
    const { username, password, confirmPassword } = req.body;
    if (password !== confirmPassword) return res.render('register', { error: "Hasła różnią się od siebie" });
    try {
        const passwordHash = await bcrypt.hash(password, 8);
        const newPlayer = new Player({ username, password: passwordHash });
        await newPlayer.save();
        res.redirect('/login');
    } catch (err) {
        res.render('register', { error: "Ta nazwa jest już zajęta" });
    }
});

app.get('/login', (req, res) => res.render('login', { error: null }));

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const foundUser = await Player.findOne({ username });
    if (foundUser && await bcrypt.compare(password, foundUser.password)) {
        req.session.playerID = foundUser._id;
        res.redirect('/game');
    } else {
        res.render('login', { error: "Nieprawidłowe dane logowania" });
    }
});

app.get('/game', checkAuth, async (req, res) => {
    const userData = await Player.findById(req.session.playerID);
    res.render('game', { user: userData });
});

app.post('/save', checkAuth, async (req, res) => {
    const { points, clickValue, autoClickPerSecond } = req.body;
    await Player.findByIdAndUpdate(req.session.playerID, { 
        points: Math.floor(points), 
        clickValue, 
        autoClickPerSecond 
    });
    res.json({ status: "ok" });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.listen(3091, () => console.log(`http://localhost:3091`));