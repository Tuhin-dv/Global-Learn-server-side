require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');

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
    await client.connect();

    const db = client.db("globallernDB");
    const tutorialsCollection = db.collection("tutorials");
    const bookingsCollection = db.collection("book-now");
    const usersCollection = db.collection("users");

    // ------------------- Tutorial APIs -------------------

    // Delete tutorial
    app.delete("/tutorials/:id", async (req, res) => {
      const { id } = req.params;
      try {
        const result = await tutorialsCollection.deleteOne({ _id: new ObjectId(id) });
        res.send({ success: true, result });
      } catch (err) {
        res.status(500).send({ success: false, message: "Delete failed" });
      }
    });

    // Update tutorial
    app.patch("/tutorials/:id", async (req, res) => {
      const { id } = req.params;
      const updatedData = req.body;

      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ success: false, message: "Invalid tutorial ID" });
      }

      try {
        const result = await tutorialsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );
        res.send({ success: true, result });
      } catch (err) {
        console.error("Update error:", err.message);
        res.status(500).send({ success: false, message: "Update failed", error: err.message });
      }
    });

    // Add tutorial
    app.post("/tutorials", async (req, res) => {
      const tutorialData = req.body;
      const result = await tutorialsCollection.insertOne(tutorialData);
      res.send(result);
    });

    // Get all tutorials
    app.get("/tutorials", async (req, res) => {
      try {
        const tutorials = await tutorialsCollection.find({}).toArray();
        res.send(tutorials);
      } catch (error) {
        res.status(500).send({ message: "Failed to fetch tutorials" });
      }
    });

    // Get single tutorial
    app.get("/tutorials/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const tutorial = await tutorialsCollection.findOne({ _id: new ObjectId(id) });
        if (!tutorial) return res.status(404).send({ message: "Tutorial not found" });
        res.send(tutorial);
      } catch (error) {
        res.status(500).send({ message: "Error fetching tutorial", error: error.message });
      }
    });

    // Get tutorials by user email
    app.get("/my-tutors", async (req, res) => {
      const userEmail = req.query.email;
      if (!userEmail) return res.status(400).send({ success: false, message: "Email is required" });

      try {
        const userTutorials = await tutorialsCollection.find({ email: userEmail }).toArray();
        res.send({ success: true, count: userTutorials.length, tutorials: userTutorials });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    // ------------------- Booking APIs -------------------

    // Get all users
    app.get("/users", async (req, res) => {
      try {
        const users = await usersCollection.find().toArray();
        res.send(users);
      } catch (error) {
        res.status(500).send({ message: "Failed to fetch users" });
      }
    });

    // Add user
    app.post("/users", async (req, res) => {
      const user = req.body;
      const existing = await usersCollection.findOne({ email: user.email });
      if (existing) {
        return res.send({ message: "User already exists" });
      }
      const result = await usersCollection.insertOne(user);
      res.send(result);
    });

    // Book a tutorial
    app.post("/book-now", async (req, res) => {
      const bookingData = req.body;
      try {
        const result = await bookingsCollection.insertOne(bookingData);
        res.send({ success: true, message: "Booked successfully", result });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    // Get bookings by user email
    app.get("/my-bookings", async (req, res) => {
      const userEmail = req.query.email;
      if (!userEmail) return res.status(400).send({ success: false, message: "Email is required" });

      try {
        const bookings = await bookingsCollection.find({ email: userEmail }).toArray();
        res.send({ success: true, bookings });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });

    // --------- New API: Increment review for booking ---------
    app.patch("/book-now/review/:id", async (req, res) => {
      const { id } = req.params;
      console.log("PATCH /book-now/review called with ID:", id);

      const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };

      try {
        const updatedBooking = await bookingsCollection.findOneAndUpdate(
          query,
          { $inc: { review: 1 } },
          { returnDocument: "after" }
        );

        if (!updatedBooking.value) {
          console.log("No booking found for update");
          return res.status(404).send({ success: false, message: "Booking not found" });
        }

        console.log("Updated Booking:", updatedBooking.value);
        res.send({ success: true, booking: updatedBooking.value });
      } catch (error) {
        console.error("Review update error:", error);
        res.status(500).send({ success: false, message: "Failed to update review" });
      }
    });



    // ------------------- Stats APIs -------------------

    // Total tutorial count
    app.get("/stats/tutorials", async (req, res) => {
      const count = await tutorialsCollection.countDocuments();
      res.send({ count });
    });

    // Total unique languages
    app.get("/stats/languages", async (req, res) => {
      const languages = await tutorialsCollection.distinct("language");
      res.send({ count: languages.length, languages });
    });

    // Total registered users
    app.get("/stats/users", async (req, res) => {
      const count = await usersCollection.countDocuments();
      res.send({ count });
    });

    // ------------------- Default -------------------

    app.get("/", (req, res) => {
      res.send("Globallern server running");
    });

  } catch (error) {
    console.error("Server error:", error);
  }
}

run();

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
