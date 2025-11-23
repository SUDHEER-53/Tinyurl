

 const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "sudheer",
  password: "Test123$",
  port: 5432,
  ssl: false,  
});

module.exports = pool;