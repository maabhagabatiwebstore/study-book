const router = require('express').Router();
const auth = require('../middleware/auth'); // JWT middleware
const Book = require('../models/Book'); // Mongoose model

// Add Book
router.post('/add', auth, async (req, res) => {
  try {
    const { title, author, description } = req.body;
    if (!title || !author) return res.status(400).json({ msg: 'Title & Author required' });

    const book = new Book({
      title,
      author,
      description,
      user: req.user.id // attach logged-in user
    });

    await book.save();
    res.json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// List all books
router.get('/list', async (req, res) => {
  try {
    const books = await Book.find();
    res.json(books);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get book by ID
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ msg: 'Book not found' });
    res.json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Edit Book
router.put('/edit/:id', auth, async (req, res) => {
  try {
    const { title, author, description } = req.body;
    let book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ msg: 'Book not found' });

    // Only owner can edit
    if (book.user.toString() !== req.user.id)
      return res.status(401).json({ msg: 'Unauthorized' });

    book.title = title || book.title;
    book.author = author || book.author;
    book.description = description || book.description;

    await book.save();
    res.json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Delete Book
router.delete('/delete/:id', auth, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ msg: 'Book not found' });

    // Only owner can delete
    if (book.user.toString() !== req.user.id)
      return res.status(401).json({ msg: 'Unauthorized' });

    // Use findByIdAndDelete instead of book.remove()
    await Book.findByIdAndDelete(req.params.id);

    res.json({ msg: 'Book deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});


module.exports = router;
