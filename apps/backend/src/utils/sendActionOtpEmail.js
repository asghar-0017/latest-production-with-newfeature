import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

/**
 * Creates a nodemailer transporter for sending emails
 */
const createTransporter = () => {
  if (!process.env.EMAIL || !process.env.EMAIL_PASS) {
    throw new Error(
      "Email configuration missing: EMAIL and EMAIL_PASS environment variables are required"
    );
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL,
      pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 60000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
  });
};

/**
 * Sends a 6-digit OTP email for invoice Edit/Delete action
 * @param {string} email - Recipient email address
 * @param {string} code - 6-digit OTP code
 * @param {string} action - 'edit' or 'delete'
 * @param {string} invoiceNumber - Invoice number/ID
 * @returns {Promise} Email sending result
 */
const sendActionOtpEmail = async (email, code, action, invoiceNumber = "") => {
  try {
    const transporter = createTransporter();

    const actionText = action.toLowerCase() === "delete" ? "Delete Invoice" : "Edit Invoice";
    const actionColor = action.toLowerCase() === "delete" ? "#d32f2f" : "#f57c00";

    const mailOptions = {
      from: `FBR Integration System <${process.env.EMAIL}>`,
      to: email,
      subject: `OTP Verification - ${actionText} ${invoiceNumber ? `(${invoiceNumber})` : ""}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #1976d2 0%, #0d47a1 100%); padding: 20px; text-align: center;">
            <h2 style="color: white; margin: 0;">FBR Integration System</h2>
          </div>
          <div style="padding: 30px; background: #ffffff;">
            <h3 style="color: #333; margin-top: 0;">Verification Required for ${actionText}</h3>
            <p style="color: #555; line-height: 1.6;">
              A request has been initiated to <strong>${actionText}</strong> for posted invoice 
              <span style="color: #1976d2; font-weight: bold;">${invoiceNumber || "N/A"}</span>.
            </p>
            <p style="color: #555; line-height: 1.6;">
              Please enter the following 6-digit OTP to verify your identity and authorize this action:
            </p>
            <div style="background: #f5f7fa; border: 2px dashed ${actionColor}; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0;">
              <span style="color: ${actionColor}; font-size: 36px; font-weight: bold; letter-spacing: 8px; font-family: monospace;">${code}</span>
            </div>
            <p style="color: #777; font-size: 13px;">
              ⏱️ This OTP code will expire in <strong>10 minutes</strong>. Do not share this code with anyone.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              This is an automated security notification from the FBR Integration System.
            </p>
          </div>
        </div>
      `,
      text: `OTP Verification Code for ${actionText}: ${code}\nInvoice: ${invoiceNumber}\n\nThis code will expire in 10 minutes.`,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`✅ Action OTP email sent successfully to ${email} for ${actionText}`);
    return result;
  } catch (error) {
    console.error(`❌ Error sending action OTP email to ${email}:`, error.message);
    throw new Error(`Failed to send verification OTP email: ${error.message}`);
  }
};

export default sendActionOtpEmail;
