const db = require('../dbConnection/db.js');

// Find user by access_name
// exports.findUserByAccessName = (access_name, callback) => {
//   const sql = 'SELECT * FROM users WHERE access_name = ?';
//   db.query(sql, [access_name], callback);
// };

const findUserByAccessName = async (access_name) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE access_name = ?';

    db.query(sql, [access_name], (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
};

// export using module.exports
module.exports = {
  findUserByAccessName
};