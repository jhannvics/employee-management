const db = require('../../dbConnection/db.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');


const saveEmployee = async (data) => {
  const hashPass = await bcrypt.hash(data.password, 10);

  const {
    name,
    email,
    phone,
    birthday,
    position,
    accessName
  } = data;

  return new Promise((resolve, reject) => {

    // 1️⃣ INSERT USER
    const sqlUser = `
      INSERT INTO users (access_name, password, status)
      VALUES (?, ?, ?)
    `;

    const userValues = [accessName, hashPass, 'Inactive'];

    db.query(sqlUser, userValues, (err, userResult) => {
      if (err) return reject(err);

      const userId = userResult.insertId;

      // 🔥 USE CURRENT DATE
      const today = new Date();

      // 2️⃣ COUNT TODAY'S EMPLOYEES
      const sqlCount = `
        SELECT COUNT(*) as count
        FROM employees
        WHERE DATE(created_at) = CURDATE()
      `;

      db.query(sqlCount, (err2, countResult) => {
        if (err2) return reject(err2);

        const count = countResult[0].count;

        // 3️⃣ GENERATE emp_id
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const yy = String(today.getFullYear()).slice(-2);
        const increment = String(count + 1).padStart(2, '0');

        const emp_id = `${mm}${dd}${yy}${increment}`;

        // 4️⃣ INSERT EMPLOYEE
        const sqlEmp = `
          INSERT INTO employees
          (emp_id, name, email, birthday, phone_number, user_id, position, employment_status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const empValues = [
          emp_id,
          name,
          email,
          birthday,
          phone,
          userId,
          position,
          'Probe'
        ];

        db.query(sqlEmp, empValues, (err3, empResult) => {
          if (err3) return reject(err3);

          resolve({
            message: 'Employee created successfully',
            emp_id,
            userId,
            employeeId: empResult.insertId
          });
        });
      });
    });
  });
};
const getAllEmployees = async () => {
  return new Promise((resolve, reject) => {

    const sql = `
      SELECT 
        e.id,
        e.emp_id AS employee_id,
        e.name,
        e.email,
        e.phone_number,
        e.birthday,
        e.position,
        e.employment_status,
        u.id AS user_id,
        u.access_name,
        u.status
      FROM employees e
      INNER JOIN users u ON e.user_id = u.id
      ORDER BY e.id DESC
    `;

    db.query(sql, (err, results) => {
      if (err) return reject(err);

      resolve(results);
    });
  });
};

const formatDateLocal = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const saveSchedule = async (data) => {
  const { employee_id, date_from, date_to, times, rest_days } = data;

  return new Promise((resolve, reject) => {

    // 1️⃣ INSERT INTO employee_schedules
    const sqlSchedule = `
      INSERT INTO employee_schedules
      (employee_id, date_from, date_to, time_schedules, rest_days, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const scheduleValues = [
      employee_id,
      date_from,
      date_to,
      JSON.stringify(times),
      JSON.stringify(rest_days),
      'active'
    ];

    db.query(sqlSchedule, scheduleValues, (err, result) => {
      if (err) return reject(err);

      const scheduleId = result.insertId;

      // 2️⃣ GENERATE DTR
      const dtrValues = [];

      let currentDate = new Date(date_from);
      const endDate = new Date(date_to);

      const restDays = Array.isArray(rest_days)
        ? rest_days
        : JSON.parse(rest_days || '[]');

      const getDayName = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
          weekday: 'long'
        });
      };

      const normalize = (str) => str.toLowerCase();

      while (currentDate <= endDate) {
        const dateStr = formatDateLocal(currentDate);

        const dayName = getDayName(dateStr);

        const isRestDay = restDays
          .map(normalize)
          .includes(normalize(dayName));

        times.forEach(t => {
          dtrValues.push([
            employee_id,
            scheduleId,
            dateStr,
            dayName,
            t.time_in,
            t.time_out,
            null,
            null,
            0,
            0,
            0,
            isRestDay ? 'REST_DAY' : 'SCHEDULED'
          ]);
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }

      // 3️⃣ INSERT INTO DTR
      const sqlDTR = `
        INSERT INTO dtr
        (
          employee_id,
          schedule_id,
          work_date,
          days,
          scheduled_time_in,
          scheduled_time_out,
          time_login,
          time_logout,
          late_minutes,
          undertime_minutes,
          overtime_minutes,
          status
        )
        VALUES ?
      `;

      db.query(sqlDTR, [dtrValues], (err2) => {
        if (err2) return reject(err2);

        resolve({
          message: 'Schedule + DTR created successfully',
          scheduleId,
          totalDTR: dtrValues.length
        });
      });
    });
  });
};


const getEmployeeDTR = async (data) => {
  const { emp_id } = data;
  return new Promise((resolve, reject) => {

    const sql = `
      SELECT 
        d.id,
        d.work_date,
        d.days,
        d.scheduled_time_in,
        d.scheduled_time_out,
        d.time_login,
        d.time_logout,
        d.late_minutes,
        d.undertime_minutes,
        d.overtime_minutes,
        d.status,
        d.schedule_id,
        d.employee_id,
        s.date_from,
        s.date_to,
        s.time_schedules
        
      FROM dtr d
      INNER JOIN employee_schedules s ON d.schedule_id = s.id
      WHERE d.employee_id = ?
      ORDER BY d.id ASC
    `;

    db.query(sql, [emp_id], (err, results) => {
      if (err) return reject(err);

      resolve(results);
    });
  });
};

const checkTimiIn = async (data) => {
  const { emp_id } = data;
  console.log('this is userId', emp_id)
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT 
            d.id, 
            d.employee_id, 
            d.work_date, 
            d.days,
            d.scheduled_time_in, 
            d.scheduled_time_out,
            d.time_login, 
            d.time_logout, 
            d.status,
            e.user_id
      FROM dtr d
      INNER JOIN employees e  ON e.emp_id = d.employee_id
      AND DATE(d.work_date) = CURDATE()
      AND d.time_login IS NOT NULL 
      AND d.time_logout IS NULL
      WHERE e.user_id = ?
      ORDER BY id ASC
    `;

    db.query(sql, [emp_id], (err, results) => {
      if (err) return reject(err);

      if (results.length > 0) {
        resolve({
          success: true,
          message: 'Already logged in',
          data: results
        });
      } else {
        resolve({
          success: false,
          message: 'No login found',
          data: []
        });
      }
    });
  });
};

const employeeTimiIn = async (data) => {
  const { userid } = data;

  return new Promise((resolve, reject) => {
    const getEmpSql = `
      SELECT emp_id 
      FROM employees 
      WHERE user_id = ?
      LIMIT 1
    `;

    db.query(getEmpSql, [userid], (err, empResult) => {
      if (err) {
        return reject({ status: 500, message: err.message || 'Database error' });
      }

      if (!empResult.length) {
        return reject({ status: 404, message: 'Employee not found' });
      }

      const emp_id = empResult[0].emp_id;

      // ✅ SINGLE QUERY ONLY
      const sql = `
        SELECT id, employee_id, work_date, days,
              scheduled_time_in, scheduled_time_out,
              time_login, time_logout, status
        FROM dtr
        WHERE employee_id = ?
        AND DATE(work_date) = CURDATE()
        AND time_login IS NULL 
        AND scheduled_time_out > NOW()
        ORDER BY id ASC
      `;

      db.query(sql, [emp_id], (err, result) => {
        if (err) {
          return reject({ status: 500, message: err.message || 'Database error' });
        }

        if (!result.length) {
          return reject({
            status: 400,
            message: 'No available schedule or already timed in'
          });
        }

        resolve(result);
      });
    });
  });
};

const employeeTimeout = async (data) => {
  const { empid } = data;

  return new Promise((resolve, reject) => {
    const getdtridSql = `
      SELECT dtr_id 
      FROM time_in_logs 
      WHERE employee_id = ?
      AND status = 'Login'
      LIMIT 1
    `;

    db.query(getdtridSql, [empid], (err, logResult) => {
      if (err) {
        return reject({ status: 500, message: err.message || 'Database error' });
      }

      if (!logResult.length) {
        return reject({ status: 404, message: 'DTR ID not found' });
      }

      const dtr_id = logResult[0].dtr_id;

      const updateSql = `
        UPDATE dtr 
        SET 
          time_logout = NOW(),
          overtime_minutes = CASE 
            WHEN scheduled_time_out < NOW()
            THEN TIMESTAMPDIFF(MINUTE, scheduled_time_out, NOW())
            ELSE 0
          END,
          undertime_minutes = CASE 
            WHEN scheduled_time_out > NOW()
            THEN TIMESTAMPDIFF(MINUTE, NOW(), scheduled_time_out)
            ELSE 0
          END
        WHERE id = ? AND time_logout IS NULL
      `;

      db.query(updateSql, [dtr_id], (err, result) => {
        if (err) {
          return reject({ status: 500, message: err.message || 'Database error' });
        }

        if (result.affectedRows === 0) {
          return reject({
            status: 400,
            message: 'No record updated (maybe already timed out)'
          });
        }

        // ✅ Correct DELETE query
        const deleteSql = `
          DELETE FROM time_in_logs
          WHERE dtr_id = ? AND employee_id = ?
        `;

        db.query(deleteSql, [dtr_id, empid], (err) => {
          if (err) {
            return reject({ status: 500, message: err.message || 'Delete failed' });
          }

          resolve({
            status: 200,
            message: 'time out success'
          });
        });
      });
    });
  });
};



const employeeConfirmTimeIn = async (data) => {
  try {
    const { dtrid } = data;

    if (!dtrid) {
      throw { status: 400, message: 'dtrid is required' };
    }

    // 1. Get employee_id from DTR
    const getDtrSql = `SELECT employee_id FROM dtr WHERE id = ?`;

    const dtrRow = await new Promise((resolve, reject) => {
      db.query(getDtrSql, [dtrid], (err, result) => {
        if (err) return reject(err);
        resolve(result[0]);
      });
    });

    if (!dtrRow) {
      throw { status: 404, message: 'DTR record not found' };
    }

    const employee_id = dtrRow.employee_id;

    // 2. Update DTR (time-in)
    const updateSql = `
      UPDATE dtr
      SET 
        time_login = NOW(),
        late_minutes = CASE
          WHEN scheduled_time_in < NOW()
          THEN TIMESTAMPDIFF(MINUTE, scheduled_time_in, NOW())
          ELSE 0
        END
      WHERE id = ?
    `;

    await new Promise((resolve, reject) => {
      db.query(updateSql, [dtrid], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });

    // 3. Insert into time_in_logs
    const insertLogSql = `
      INSERT INTO time_in_logs (employee_id, dtr_id)
      VALUES (?, ?)
    `;

    await new Promise((resolve, reject) => {
      db.query(insertLogSql, [employee_id, dtrid], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });

    return {
      message: 'Time In Successfully Saved',
      dtrid,
      employee_id
    };

  } catch (err) {
    throw {
      status: err.status || 500,
      message: err.message || 'Something went wrong'
    };
  }
};

module.exports = {
  saveEmployee,
  getAllEmployees,
  saveSchedule,
  getEmployeeDTR,
  employeeTimiIn,
  employeeTimeout,
  employeeConfirmTimeIn,
  checkTimiIn
};