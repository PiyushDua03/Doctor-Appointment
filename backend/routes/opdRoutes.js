const express = require('express');
const router = express.Router();
const {
  getDoctorOpdQueue,
  getMyOpdQueues,
  callNextOpdToken,
} = require('../controllers/opdController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/my-queues', getMyOpdQueues);
router.get('/doctor/:doctorId', getDoctorOpdQueue);
router.post('/call-next', authorize('doctor'), callNextOpdToken);

module.exports = router;
