const Joi = require('joi');

/**
 * POST /teams/:teamId/invite
 * Bonus feature — stubbed email invite (no SMTP required).
 * Logs the invite and returns a success response.
 * In production, replace the console.log with a real email service (SendGrid, SES, etc).
 */
const inviteSchema = Joi.object({
  email: Joi.string().email().required(),
});

const inviteMember = async (req, res, next) => {
  try {
    const { error, value } = inviteSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const { email } = value;
    const teamId    = parseInt(req.params.teamId);
    const invitedBy = req.user.name;

    // Stub: In production, send a real email here
    console.log(`[INVITE STUB] Team ${teamId}: ${invitedBy} invited ${email}`);

    // Simulate the invite token that would be in a real email link
    const fakeToken = Buffer.from(`${teamId}:${email}:${Date.now()}`).toString('base64');

    return res.status(200).json({
      message: `Invite sent to ${email} (stubbed — no email delivered).`,
      stub: {
        to:        email,
        team_id:   teamId,
        invited_by: invitedBy,
        invite_link: `${process.env.CLIENT_URL}/invite?token=${fakeToken}`,
        note: 'Replace this stub with a real email provider (SendGrid, SES, Resend) in production.',
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { inviteMember };
