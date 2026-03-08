require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express(); 
const fs = require('fs');
const session = require("express-session");



// Middleware chung
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Layout + View

app.set("view engine", "ejs");
app.set('views', [
  path.join(__dirname, 'views'),
  path.join(__dirname, 'helpers')
]);

app.set('view cache', false);
app.set('trust proxy', true);
// CORS
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'DELETE'],
}));



// Tự động load router
const routersPath = path.join(__dirname, 'routers');
fs.readdirSync(routersPath).forEach(file => {
  if (file.endsWith('.router.js')) {
    const router = require(path.join(routersPath, file));
    app.use('/', router);
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, function() {
  console.log('Node server running @ http://localhost:' + PORT);
});

module.exports = app;
