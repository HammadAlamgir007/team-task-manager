const Joi = require('joi');

// ── Auth ───────────────────────────────────────────────────────────────────

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// ── Teams ──────────────────────────────────────────────────────────────────

const createTeamSchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  description: Joi.string().max(500).allow('', null),
});

const addMemberSchema = Joi.object({
  email: Joi.string().email().required(),
});

// ── Tasks ──────────────────────────────────────────────────────────────────

const createTaskSchema = Joi.object({
  title: Joi.string().min(2).max(255).required(),
  description: Joi.string().max(2000).allow('', null),
  status: Joi.string().valid('todo', 'in_progress', 'done').default('todo'),
  priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
  team_id: Joi.number().integer().required(),
  assigned_to: Joi.number().integer().allow(null),
  due_date: Joi.date().iso().allow(null),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(2).max(255),
  description: Joi.string().max(2000).allow('', null),
  status: Joi.string().valid('todo', 'in_progress', 'done'),
  priority: Joi.string().valid('low', 'medium', 'high'),
  assigned_to: Joi.number().integer().allow(null),
  due_date: Joi.date().iso().allow(null),
}).min(1); // At least one field required for update

// ── Validate helper ────────────────────────────────────────────────────────

/**
 * Returns Express middleware that validates req.body against a Joi schema.
 * Passes a Joi-tagged error to next() on failure so errorHandler catches it.
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    error.isJoi = true;
    return next(error);
  }
  req.body = value; // Replace body with sanitised + defaulted values
  next();
};

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  createTeamSchema,
  addMemberSchema,
  createTaskSchema,
  updateTaskSchema,
};
