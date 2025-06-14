require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// MongoDB URI & client setup
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);

async function run() {
  try {
    await client.connect();
    console.log(" MongoDB Connected Successfully");

    const db = client.db("globallernDB");
    const tutorialsCollection = db.collection("tutorials");
    const bookingsCollection = db.collection("book-now"); 

    //  POST: Book a tutorial
    app.post("/book-now", async (req, res) => {
      const bookingData = req.body;
      try {
        const result = await bookingsCollection.insertOne(bookingData);
        res.send({ success: true, message: "Booked successfully", result });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    //  GET: Fetch all bookings for a specific user by email
    app.get("/my-bookings", async (req, res) => {
      const userEmail = req.query.email;
      if (!userEmail) {
        return res.status(400).send({ success: false, message: "Email is required" });
      }

      try {
        const bookings = await bookingsCollection.find({ email: userEmail }).toArray();
        res.send({ success: true, bookings });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    //  GET: Fetch tutorials added by a specific user
    app.get("/my-tutors", async (req, res) => {
      const userEmail = req.query.email;
      if (!userEmail) {
        return res.status(400).send({ success: false, message: "Email is required" });
      }

      try {
        const userTutorials = await tutorialsCollection.find({ email: userEmail }).toArray();
        res.send({ success: true, count: userTutorials.length, tutorials: userTutorials });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    // POST: Add a tutorial
    app.post("/tutorials", async (req, res) => {
      const tutorialData = req.body;
      const result = await tutorialsCollection.insertOne(tutorialData);
      res.send(result);
    });

    //  GET: Single tutorial by ID
    app.get("/tutorials/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const tutorial = await tutorialsCollection.findOne({ _id: new ObjectId(id) });
        if (!tutorial) {
          return res.status(404).send({ message: "Tutorial not found" });
        }
        res.send(tutorial);
      } catch (error) {
        res.status(500).send({ message: "Error fetching tutorial", error: error.message });
      }
    });

    // ✅ GET: All tutorials
    app.get("/tutorials", async (req, res) => {
      try {
        const tutorials = await tutorialsCollection.find({}).toArray();
        res.send(tutorials);
      } catch (error) {
        res.status(500).send({ message: "Failed to fetch tutorials" });
      }
    });

 
    app.get("/", (req, res) => {
      res.send("🚀 Globallern server running");
    });

  } catch (error) {
    console.error("❌ MongoDB Error:", error);
  }
}
run();

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
