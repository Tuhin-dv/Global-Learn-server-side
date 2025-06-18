require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB URI
const uri = `mongodb+srv://${process.env.SECRET_USER}:${process.env.SECRET_KEY}@cluster.zg1bslu.mongodb.net/globallernDB?retryWrites=true&w=majority&appName=Cluster`;
const client = new MongoClient(uri);

async function run() {
  try {
    // await client.connect();
    const db = client.db("globallernDB");
    const tutorialsCollection = db.collection("tutorials");
    const bookingsCollection = db.collection("book-now");
    const usersCollection = db.collection("users");


    // ------------------ Tutorials APIs ------------------

    app.post("/tutorials", async (req, res) => {
      const data = req.body;
      const result = await tutorialsCollection.insertOne(data);
      res.send(result);
    });

    app.get("/tutorials", async (req, res) => {
      const result = await tutorialsCollection.find().toArray();
      res.send(result);
    });

    app.get("/tutorials/:id", async (req, res) => {
      const id = req.params.id;
      try {
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ message: "Invalid tutorial ID" });
        }
        const tutorial = await tutorialsCollection.findOne({ _id: new ObjectId(id) });
        if (!tutorial) return res.status(404).send({ message: "Tutorial not found" });
        res.send(tutorial);
      } catch (error) {
        res.status(500).send({ message: "Error fetching tutorial", error: error.message });
      }
    });

    app.get("/my-tutors", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ message: "Email is required" });

      const result = await tutorialsCollection.find({ email }).toArray();
      res.send({ success: true, tutorials: result });
    });

    app.delete("/tutorials/:id", async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: "Invalid tutorial ID" });
      }
      const result = await tutorialsCollection.deleteOne({ _id: new ObjectId(id) });
      res.send({ success: true, result });
    });

    app.patch("/tutorials/:id", async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ message: "Invalid tutorial ID" });
      }
      const data = req.body;
      const result = await tutorialsCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: data }
      );
      res.send({ success: true, result });
    });

    // ------------------ User APIs ------------------

    app.post("/users", async (req, res) => {
      const user = req.body;
      const existing = await usersCollection.findOne({ email: user.email });
      if (existing) return res.send({ message: "User already exists" });

      const result = await usersCollection.insertOne(user);
      res.send(result);
    });

    app.get("/users", async (req, res) => {
      const result = await usersCollection.find().toArray();
      res.send(result);
    });

    // ------------------ Booking APIs ------------------

    app.post("/book-now", async (req, res) => {
      const booking = req.body;
      const result = await bookingsCollection.insertOne(booking);
      res.send({ success: true, message: "Booked successfully", result });
    });

    app.get("/my-bookings", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ message: "Email is required" });

      const bookings = await bookingsCollection.find({ email }).toArray();
      res.send({ success: true, bookings });
    });

    // PATCH review: increment review count
// PATCH review: increment review count in both bookings and tutorials
app.patch("/book-now/review/:id", async (req, res) => {
  const bookingId = req.params.id;
  if (!ObjectId.isValid(bookingId)) {
    return res.status(400).json({ success: false, message: "Invalid booking ID" });
  }
  try {
    const booking = await bookingsCollection.findOne({ _id: new ObjectId(bookingId) });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    if (booking.hasReviewed) {
      return res.status(400).json({ success: false, message: "Review already given" });
    }
    // increment review and set hasReviewed true
    const updatedBooking = await bookingsCollection.findOneAndUpdate(
      { _id: new ObjectId(bookingId) },
      { $inc: { review: 1 }, $set: { hasReviewed: true } },
      { returnDocument: "after" }
    );
    if (booking.tutorialId && ObjectId.isValid(booking.tutorialId)) {
      await tutorialsCollection.updateOne(
        { _id: new ObjectId(booking.tutorialId) },
        { $inc: { review: 1 } }
      );
    }
    res.json({ success: true, booking: updatedBooking.value, message: "Review updated" });
  } catch (error) {
    console.error("Review update error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});


    // ------------------ Stats APIs ------------------

    app.get("/stats/tutorials", async (req, res) => {
      const count = await tutorialsCollection.countDocuments();
      res.send({ count });
    });

    app.get("/stats/languages", async (req, res) => {
      const langs = await tutorialsCollection.distinct("language");
      res.send({ count: langs.length, languages: langs });
    });

    app.get("/stats/users", async (req, res) => {
      const count = await usersCollection.countDocuments();
      res.send({ count });
    });

    // ------------------ Default Route ------------------

    app.get("/", (req, res) => {
      res.send("🌍 Globallern Server is Running!");
    });

  } catch (err) {
    console.error("DB connection error:", err.message);
  }
}

run();

app.listen(port, () => {
  console.log(`🚀 Server is live on http://localhost:${port}`);
});
