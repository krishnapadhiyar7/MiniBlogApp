const express = require("express");
const app = express();
const port = 8080;
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const methodOverride = require("method-override");
const session = require("express-session");

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "inkflow-secret",
    resave: false,
    saveUninitialized: true,
  })
);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  next();
});

/* ---------------- DATA ---------------- */
let posts = [
  {
    id: uuidv4(),
    username: "Krishna",
    content: "This is my first blog on InkFlow.",
    likes: [],
    comments: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

/* ---------------- AUTH ---------------- */
app.get("/login", (req, res) => res.render("login"));

app.post("/login", (req, res) => {
  req.session.user = req.body.username.trim();
  res.redirect("/blog");
});

app.post("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

/* ---------------- PAGES ---------------- */
app.get("/", (req, res) => res.render("home"));

app.get("/blog", (req, res) => {
  res.render("index", { posts, searchQuery: "" });
});

/* DASHBOARD */
app.get("/dashboard", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  const myPosts = posts.filter(p => p.username === req.session.user);
  res.render("dashboard", { myPosts });
});

/* USER PROFILE */
app.get("/users/:username", (req, res) => {
  const { username } = req.params;
  const userPosts = posts.filter(p => p.username === username);

  if (userPosts.length === 0) return res.redirect("/blog");

  const totalLikes = userPosts.reduce(
    (sum, p) => sum + p.likes.length,
    0
  );

  res.render("profile", {
    profileUser: username,
    userPosts,
    totalLikes,
  });
});

/* WRITE */
app.get("/write", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.render("new");
});

app.post("/write", (req, res) => {
  posts.push({
    id: uuidv4(),
    username: req.session.user,
    content: req.body.content,
    likes: [],
    comments: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  res.redirect("/blog");
});

/* SHOW */
app.get("/blog/:id", (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  res.render("show", { post });
});

/* LIKE */
app.post("/blog/:id/like", (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const post = posts.find(p => p.id === req.params.id);
  const user = req.session.user;

  if (post.likes.includes(user)) {
    post.likes = post.likes.filter(u => u !== user);
  } else {
    post.likes.push(user);
  }
  res.redirect("/blog/" + post.id);
});

/* COMMENT */
app.post("/blog/:id/comment", (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const post = posts.find(p => p.id === req.params.id);
  post.comments.push({
    id: uuidv4(),
    user: req.session.user,
    text: req.body.comment,
    createdAt: new Date(),
  });

  res.redirect("/blog/" + post.id);
});

/* EDIT / DELETE */
app.get("/blog/:id/edit", (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  if (post.username !== req.session.user) return res.redirect("/blog");
  res.render("edit", { post });
});

app.patch("/blog/:id", (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  post.content = req.body.content;
  post.updatedAt = new Date();
  res.redirect("/dashboard");
});

app.delete("/blog/:id", (req, res) => {
  posts = posts.filter(p => p.id !== req.params.id);
  res.redirect("/dashboard");
});

app.listen(port, () =>
  console.log(`Server running on http://localhost:${port}`)
);
