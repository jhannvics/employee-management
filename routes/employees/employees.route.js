const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const employeeService = require('../../services/employees/employees.service');

module.exports = (io) => {

router.post('/', async (req, res) => {
  
        // console.log(req.body);
         try {
            const messageres = await employeeService.saveEmployee(req.body);
            console.log(messageres)
            res.json({
              message: messageres
            });
            
          } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
          }
    
});

router.get('/', async (req, res) => {
  try {
    const employees = await employeeService.getAllEmployees();
    
    res.json({
      data: employees
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch employees' });
  }
});

router.post('/schedules', async (req, res) => {
  try {
    const result = await employeeService.saveSchedule(req.body);

    res.json({
      message: 'Schedule saved successfully',
      data: result
    });

  } catch (error) {
    console.error('Schedule error:', error);
    res.status(500).json({ message: 'Failed to save schedule' });
  }
});

router.post('/dtr', async (req, res) => {
  try {
    const result = await employeeService.getEmployeeDTR(req.body);

    res.json({
      data: result
    });

  } catch (error) {
    console.error('dtr fetching error:', error);
    res.status(500).json({ message: 'Failed to fetch dtr' });
  }
});

router.post('/timein', async (req, res) => {
  try {
    const result = await employeeService.employeeTimiIn(req.body);
    console.log('schedule',result)
    res.json({
      data: result
    });

  } catch (error) {
    console.error('logs fetching error:', error);

    res.status(error.status || 500).json({
      message: error.message || 'Internal Server Error'
    });
  }
});

router.post('/timeout', async (req, res) => {
  try {
    const result = await employeeService.employeeTimeout(req.body);

    console.log('timeout result:', result);

    res.status(result.status || 200).json({
      message: result.message
    });

  } catch (error) {
    console.error('timeout error:', error);

    res.status(error.status || 500).json({
      message: error.message || 'Internal Server Error'
    });
  }
});

router.post('/confirm_timein', async (req, res) => {
  try {
    const result = await employeeService.employeeConfirmTimeIn(req.body);

    //  res.cookie('dtr_id', req.body.dtrid, {
    //   httpOnly: false, // set true if you DON'T need JS access
    //   maxAge: 8 * 60 * 60 * 1000, // 8 hours (adjust as needed)
    //   sameSite: 'lax'
    // });

    res.cookie('dtr_id', String(req.body.dtrid), {
      httpOnly: false,
      maxAge: 8 * 60 * 60 * 1000,
      sameSite: 'none',   // ✅ required for cross-origin
      secure: true        // ✅ required with 'none'
    });


    // ✅ emit realtime update
      io.emit('loginUpdated', {
        dtrId: req.body.dtrid,
        status: true,
        type: 'confirm_timein'
      });

    console.log('this result',result);

    res.status(200).json(result); // 👈 don't wrap again
  } catch (error) {
    console.error(error);

    res.status(error.status || 500).json({
      message: error.message || 'Server error'
    });
  }
});

router.post('/checkTimeIn', async (req, res) => {
  try {
    const result = await employeeService.checkTimiIn(req.body);

    res.json(result); // already structured
    console.log('this is the result',result)
  } catch (error) {
    console.error('logs fetching error:', error);

    res.status(error.status || 500).json({
      message: error.message || 'Internal Server Error'
    });
  }
});

return router;
// module.exports = router;
};