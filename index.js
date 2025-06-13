require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);

async function run() {
    try {
        await client.connect();
        console.log("✅ MongoDB Connected Successfully");

        const db = client.db("globallernDB");
        const tutorialsCollection = db.collection("tutorials");

        // POST route to insert tutorial
        app.post("/tutorials", async (req, res) => {
            const tutorialData = req.body;
            console.log("📥 Received Tutorial:", tutorialData);

            const result = await tutorialsCollection.insertOne(tutorialData);
            res.send(result);
        });

        // GET single tutorial by ID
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


        // GET route to fetch all tutorials
        app.get("/tutorials", async (req, res) => {
            try {
                const tutorials = await tutorialsCollection.find({}).toArray();
                res.send(tutorials);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch tutorials" });
            }
        });


        // Test route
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
