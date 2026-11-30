require('dotenv').config()
const express = require('express');
const { MongoClient, ObjectId } = require("mongodb")
const app = express()
const port = 3000

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const cors = require("cors");
app.use(cors())
app.use(express.json())


app.get('/', (req, res) => {
    res.send('Activities running')
})
const client = new MongoClient(`${process.env.MONGODB_URI}`);
async function connectToMongoDB() {
    try {
        const db = client.db("ActivitiesTracker")
        const activitiesCollection = db.collection("activities")
        const usersCollections = db.collection("users")

        app.post("/activities", async (req, res) => {
            const activity = req.body // 5 am
            const result = await activitiesCollection.insertOne(activity) // 11pm
            res.send(result)
        })

        app.post("/user", async (req, res) => {
            const userInfo = req.body
            const result = await usersCollections.insertOne(userInfo)
            res.send(result)
            console.log(result);

        })

        app.get("/next-start-time", async (req, res) => {
            try {
                const { email } = req.query
                if (!email) {
                    throw new Error('Email does not exist')
                }
                const time = await activitiesCollection.findOne({ email }, { sort: { _id: -1 }, projection: { _id: 0, endTime: 1 } })
                if (!time) {
                    return res.send(new Date())
                }

                res.send(time.endTime)
            } catch (error) {
                res.status(500).send({
                    error,
                    message: error.message || "Something went wrong"
                })
            }

        })
        // .com/
        const tempConsoleLog = (data) => {
            console.error(data)
        }
        // ai khane total 3 ta bug ache 
        app.get("/activities", async (req, res) => {
            // today , all
            const { search, from, to, email, limit, skip } = req.query

            console.log("backend email", email);
            console.log(from, to)

            let query = {
                email: email
            }

            if (search) {
                query.description = {
                    $regex: search,
                    $options: "i"
                }
            }
            if (from) {
                // const newFrom = new Date(from).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })
                // const settledFromTime = new Date(from).setHours(0, 0, 0, 0)
                // const queryFromTime = new Date(settledFromTime).toISOString()
                query.startTime = { $gte: from }
                // console.log({ newFrom, settledFromTime: new Date(settledFromTime), queryFromTime });
            }
            if (to) {
                // const newTo = new Date(to).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })
                // const settledToTime = new Date(to).setHours(23, 59, 59, 999)
                // const queryToTime = new Date(settledToTime).toISOString()
                query.endTime = { $lte: to }
                // console.log({ newTo, settledToTime: new Date(settledToTime), queryToTime });
            }
            // else {
            //     query.endTime = { $lte: new Date(new Date().setHours(23, 59, 59, 999)).toISOString() }
            // }

            // console.log("Query", query);
            const totalActivitiesCounts = await activitiesCollection.countDocuments(query)
            console.log("total", totalActivitiesCounts);



            const result = await activitiesCollection.find(query).sort({ _id: -1 }).skip(Number(skip) || 0).limit(Number(limit || 0)).toArray() // pb is coming here pb is i am getting end time automatically. 
            tempConsoleLog(result)
            res.send({ result, totalActivitiesCounts })
            console.log(totalActivitiesCounts);

        })

        app.delete("/activity/:id", async (req, res) => {
            const { id } = req.params
            const query = { _id: new ObjectId(id) }
            const result = await activitiesCollection.deleteOne(query)
            res.send(result)

        })







        console.log("You successfully connected to MongoDB!");
        return client;
    } catch (err) {
        console.dir(err);
    }
}
connectToMongoDB()

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})