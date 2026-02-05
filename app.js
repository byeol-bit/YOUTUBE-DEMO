const express = require('express')
const app = express()
app.listen(1234)
app.use(express.json())

const userRouter = require('./routes/users')
const channelRouter = require('./routes/channels')

app.use("/", userRouter)
app.use("/channels", channelRouter)