require('dotenv').config();
const mongoose = require('mongoose');
const asyncHandler = require('../Utills/AsyncHandle.Util')
const ApiError = require('../Utills/ApiError.Util')

const DbConfigration = asyncHandler(async() => {
      try {
       const connection = await mongoose.connect(process.env.Mongo_Uri)

    //    const connection_name = await process.env.Mongo_name;

    //    console.log(`mongoDB ${connection_name} is connected: ${connection}`)
        console.log(`mongodb is connected: ${connection}`)

    } catch (error) {
        throw  new ApiError(500, `DB not found`)
        process.exit(1)
    }
})

module.exports = DbConfigration;