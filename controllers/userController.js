'use strict';
const User = require('../models/User');

const list = async (req, res) => {
  try {
    const users = await User.find().select('id name email role createdAt');
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
};

const getOne = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('id name email role createdAt');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user' });
  }
};

module.exports = { list, getOne };
