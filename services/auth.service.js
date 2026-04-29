const db = require('../dbConnection/db.js');

const findUserByAccessName = async (access_name) => {
  return new Promise((resolve, reject) => {
    // const sql = 'SELECT * FROM users WHERE access_name = ?';
     const sql = `
      SELECT u.*, e.position, e.emp_id
      FROM users u
      LEFT JOIN employees e ON e.user_id = u.id
      WHERE u.access_name = ?
    `;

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