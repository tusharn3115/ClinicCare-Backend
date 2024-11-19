export const adminLoginOtpSendTemplate = (otp, email) => {
  return `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: Arial, sans-serif;
                background-color: #f4f7fa;
                margin: 0;
                padding: 0;
              }
              .container {
                background-color: #ffffff;
                margin: 0 auto;
                padding: 40px 20px;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                max-width: 600px;
                text-align: center;
              }
              h1 {
                color: #333333;
                font-size: 28px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              p {
                color: #666666;
                font-size: 16px;
                margin-bottom: 20px;
              }
              .otp {
                font-size: 24px;
                color: #28a745;
                font-weight: bold;
                margin: 20px 0;
              }
              .footer {
                margin-top: 20px;
                font-size: 14px;
                color: #aaaaaa;
              }
              .footer a {
                color: #0062cc;
                text-decoration: none;
              }
              .footer a:hover {
                text-decoration: underline;
              }
              .logo {
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Welcome to Clinic Care!</h1>
              <p>Your OTP for account verification is below:</p>
              <div class="otp">${otp}</div>
              <p>Please enter this OTP within the next 15 minutes to verify your admin account.</p>
              <p class="footer">This email is meant for ${email}</p>
            </div>
          </body>
        </html>
      `;
};

export const adminLoginPermissionTemplate = (name, permission, email) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #333333;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
          }
          .permissions {
            font-size: 18px;
            color: #17a2b8;
            font-weight: bold;
            margin: 20px 0;
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          .footer a {
            color: #0062cc;
            text-decoration: none;
          }
          .footer a:hover {
            text-decoration: underline;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            font-size: 16px;
            color: #ffffff;
            background-color: #28a745;
            border-radius: 4px;
            text-decoration: none;
            margin-top: 20px;
          }
          .logo {
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Hello ${name},</h1>
          <p>Congratulations! You have been granted admin access on Clinic Care.</p>
          <p>You now have the following permissions:</p>
          <div class="permissions">${permission}</div>
          <p>To log in and start managing Clinic Care, click the button below:</p>
          <a href="https://clinic-care-three.vercel.app/auth/login" class="button">Log In to Clinic Care</a>
          <p class="footer">If you did not request this access or have any questions, please contact support.</p>
       <p class="footer">This email is meant for ${email}</p>
          </div>
      </body>
    </html>
  `;
};

export const forgotPasswordOtpTemplate = (otp, email) => {
  return `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: Arial, sans-serif;
                background-color: #f4f7fa;
                margin: 0;
                padding: 0;
              }
              .container {
                background-color: #ffffff;
                margin: 0 auto;
                padding: 40px 20px;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                max-width: 600px;
                text-align: center;
              }
              h1 {
                color: #333333;
                font-size: 28px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              p {
                color: #666666;
                font-size: 16px;
                margin-bottom: 20px;
              }
              .otp {
                font-size: 24px;
                color: #dc3545;
                font-weight: bold;
                margin: 20px 0;
              }
              .footer {
                margin-top: 20px;
                font-size: 14px;
                color: #aaaaaa;
              }
              .footer a {
                color: #0062cc;
                text-decoration: none;
              }
              .footer a:hover {
                text-decoration: underline;
              }
              .logo {
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Password Reset Request</h1>
              <p>We received a request to reset the password for your account.</p>
              <p>Your OTP for resetting your password is below:</p>
              <div class="otp">${otp}</div>
              <p>Please enter this OTP within the next 15 minutes to reset your password.</p>
              <p>If you did not request this password reset, please ignore this email.</p>
              <p class="footer">This email is meant for ${email}</p>
            </div>
          </body>
        </html>
      `;
};

export const passwordChangeConfirmationTemplate = (email) => {
  return `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: Arial, sans-serif;
                background-color: #f4f7fa;
                margin: 0;
                padding: 0;
              }
              .container {
                background-color: #ffffff;
                margin: 0 auto;
                padding: 40px 20px;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                max-width: 600px;
                text-align: center;
              }
              h1 {
                color: #333333;
                font-size: 28px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              p {
                color: #666666;
                font-size: 16px;
                margin-bottom: 20px;
              }
              .success {
                font-size: 24px;
                color: #28a745;
                font-weight: bold;
                margin: 20px 0;
              }
              .footer {
                margin-top: 20px;
                font-size: 14px;
                color: #aaaaaa;
              }
              .footer a {
                color: #0062cc;
                text-decoration: none;
              }
              .footer a:hover {
                text-decoration: underline;
              }
              .logo {
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Password Changed Successfully!</h1>
              <p>Your password has been reset successfully.</p>
              <div class="success">Success!</div>
              <p>If you did not initiate this change, please contact our support team immediately.</p>
              <p class="footer">This email is meant for ${email}</p>
            </div>
          </body>
        </html>
      `;
};

export const loginOtpTemplate = (otp, email) => {
  return `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: Arial, sans-serif;
                background-color: #f4f7fa;
                margin: 0;
                padding: 0;
              }
              .container {
                background-color: #ffffff;
                margin: 0 auto;
                padding: 40px 20px;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                max-width: 600px;
                text-align: center;
              }
              h1 {
                color: #333333;
                font-size: 28px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              p {
                color: #666666;
                font-size: 16px;
                margin-bottom: 20px;
              }
              .otp {
                font-size: 24px;
                color: #28a745;
                font-weight: bold;
                margin: 20px 0;
              }
              .footer {
                margin-top: 20px;
                font-size: 14px;
                color: #aaaaaa;
              }
              .footer a {
                color: #0062cc;
                text-decoration: none;
              }
              .footer a:hover {
                text-decoration: underline;
              }
              .logo {
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Login OTP Request</h1>
              <p>We received a request to log into your account.</p>
              <p>Your OTP for logging in is below:</p>
              <div class="otp">${otp}</div>
              <p>Please enter this OTP within the next 15 minutes to access your account.</p>
              <p>If you did not request this login, please ignore this email.</p>
              <p class="footer">This email is meant for ${email}</p>
            </div>
          </body>
        </html>
      `;
};

export const doctorAccountCreateTemplate = (name, email, password) => {
  return `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: Arial, sans-serif;
                background-color: #f4f7fa;
                margin: 0;
                padding: 0;
              }
              .container {
                background-color: #ffffff;
                margin: 0 auto;
                padding: 40px 20px;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                max-width: 600px;
                text-align: center;
              }
              h1 {
                color: #333333;
                font-size: 28px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              p {
                color: #666666;
                font-size: 16px;
                margin-bottom: 20px;
              }
              .credentials {
                font-size: 20px;
                color: #007bff;
                font-weight: bold;
                margin: 20px 0;
              }
              .password {
                color: #d9534f; /* Different color for the password */
                font-weight: bold;
              }
              .footer {
                margin-top: 20px;
                font-size: 14px;
                color: #aaaaaa;
              }
              .footer a {
                color: #0062cc;
                text-decoration: none;
              }
              .footer a:hover {
                text-decoration: underline;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Welcome to clinicCare!</h1>
              <p>Dear ${name},</p>
              <p>Your account has been successfully created on clinicCare. Below are your login credentials:</p>
              <div class="credentials">
                <p>Email: ${email}</p>
                <p>Password: <span class="password">${password}</span></p>
              </div>
              <p>Please change your password after logging in to keep your account secure.</p>
              <p>If you have any questions, feel free to reach out to our support team.</p>
              <p class="footer">This email is intended for ${email}. Thank you for joining clinicCare!</p>
            </div>
          </body>
        </html>
      `;
};

export const completedDoctorAccountTemplate = (name, email) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #333333;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          .footer a {
            color: #0062cc;
            text-decoration: none;
          }
          .footer a:hover {
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Congratulations, ${name}!</h1>
          <p>Your application has been successfully completed.</p>
          <p>You are now eligible to serve your services on the <strong>clinicCare</strong> platform.</p>
          <p>We are excited to have you on board!</p>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <p class="footer">This email is intended for ${email}. Thank you for joining clinicCare!</p>
        </div>
      </body>
    </html>
  `;
};

export const rejectedDoctorAccountTemplate = (name, email, reason) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #d9534f; /* Red color for rejection */
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          .footer a {
            color: #0062cc;
            text-decoration: none;
          }
          .footer a:hover {
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Application Rejected</h1>
          <p>Dear ${name},</p>
          <p>We regret to inform you that your application has been rejected.</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p>You can re-upload your documents for review. Please ensure that all required documents meet our guidelines.</p>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <p class="footer">This email is intended for ${email}. Thank you for your interest in clinicCare!</p>
        </div>
      </body>
    </html>
  `;
};

export const bannedDoctorAccountTemplate = (name, reason, email) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #333333;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          .footer a {
            color: #0062cc;
            text-decoration: none;
          }
          .footer a:hover {
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Account Banned Notification</h1>
          <p>Dear ${name},</p>
          <p>We regret to inform you that your account on the <strong>clinicCare</strong> platform has been banned.</p>
          <p><strong>Reason for ban:</strong> ${reason}</p>
          <p>If you believe this is a mistake, please contact our support team for further assistance.</p>
          <p>Thank you for your understanding.</p>
          <p class="footer">This email is intended for ${email}. We appreciate your cooperation.</p>
        </div>
      </body>
    </html>
  `;
};

export const userVerificationTemplate = (name, verificationLink, token) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #333333;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
            line-height: 1.5;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            font-size: 16px;
            color: #ffffff; /* Text color */
            background-color: #28a745; /* Button background color */
            border-radius: 4px;
            text-decoration: none; /* Remove underline */
            margin-top: 20px;
            transition: background-color 0.3s;
          }
          .button:hover {
            background-color: #218838; /* Darker shade on hover */
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          .token {
            background-color: #e9ecef;
            padding: 10px;
            border-radius: 4px;
            font-family: monospace;
            color: #333;
            margin: 20px 0;
            display: inline-block;
            word-break: break-all;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Hello ${name},</h1>
          <p>Thank you for registering with Clinic Care!</p>
          <p>Please click the button below to verify your email address:</p>
          <a href="${verificationLink}" class="button">Verify Email Address</a>
          <p>Or paste this URL into your browser:</p>
          <p class="token">${verificationLink}</p>
          <p>Verification Token: <strong class="token">${token}</strong></p>
          <p class="footer">If you did not create an account, please ignore this email.</p>
        </div>
      </body>
    </html>
  `;
};

export const appointmentConfirmationTemplate = (savedAppointment, username, appointmentNumber, clinicData, doctorId, doctorName, merchantTransactionId) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #333333;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
            line-height: 1.5;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            font-size: 16px;
            color: #ffffff;
            background-color: #007bff;
            border-radius: 4px;
            text-decoration: none;
            margin-top: 20px;
            transition: background-color 0.3s;
          }
          .button:hover {
            background-color: #0056b3;
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          table, th, td {
            border: 1px solid #dddddd;
            text-align: left;
            padding: 8px;
          }
          th {
            background-color: #f8f9fa;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Appointment Confirmation</h1>
          <p>Hello ${username},</p>
          <p>We are excited to confirm your appointment with Dr. ${doctorName} at ${clinicData.name}.</p>
          <p><strong>Appointment Number:</strong> ${appointmentNumber}</p>
          <p><strong>Transaction Number:</strong> ${merchantTransactionId}</p>
          <p><strong>Appointment Details:</strong></p>
          <table>
            <tr>
              <th>Treatment Name</th>
              <td>${savedAppointment.service.treatmentName}</td>
            </tr>
            <tr>
              <th>Specialty</th>
              <td>${savedAppointment.service.specialty}</td>
            </tr>
            <tr>
              <th>Appointment Date</th>
              <td>${savedAppointment.appointmentDate}</td>
            </tr>
            <tr>
              <th>Appointment Time</th>
              <td>${savedAppointment.appointmentTime}</td>
            </tr>
            <tr>
              <th>Fees</th>
              <td>₹${savedAppointment.service.fees}</td>
            </tr>
            <tr>
              <th>Platform Fee</th>
              <td>₹${savedAppointment.service.platformFee}</td>
            </tr>
            <tr>
              <th>Grand Total</th>
              <td>₹${savedAppointment.service.fees + savedAppointment.service.platformFee}</td>
            </tr>
          </table>
          <p><strong>Clinic Address:</strong></p>
          <p>${clinicData.address}</p>
          <p>Click the button below to view the clinic's location on Google Maps:</p>
          <a href="https://www.google.com/maps?q=${clinicData.lat},${clinicData.long}" class="button" target="_blank">View Clinic Location</a>
          <p>Please don't forget to give your feedback and rate the doctor. Click the link below to rate Dr. ${doctorName}:</p>
          <a href="https://clinic-care-three.vercel.app/user/doctor-rating/${doctorId}" class="button" target="_blank">Rate Doctor</a>
          <p class="footer">If you did not book this appointment, please ignore this email.</p>
        </div>
      </body>
    </html>
  `;
};


export const transactionFailedTemplate = (AppointmentTemp, username, doctorName, merchantTransactionId) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f7fa;
            margin: 0;
            padding: 0;
          }
          .container {
            background-color: #ffffff;
            margin: 0 auto;
            padding: 40px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            max-width: 600px;
            text-align: center;
          }
          h1 {
            color: #e74c3c;
            font-size: 28px;
            margin-bottom: 20px;
            font-weight: bold;
          }
          p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 20px;
            line-height: 1.5;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            font-size: 16px;
            color: #ffffff; /* Text color */
            background-color: #ff4747; /* Button background color */
            border-radius: 4px;
            text-decoration: none; /* Remove underline */
            margin-top: 20px;
            transition: background-color 0.3s;
          }
          .button:hover {
            background-color: #e04e4e; /* Darker shade on hover */
          }
          .footer {
            margin-top: 20px;
            font-size: 14px;
            color: #aaaaaa;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          table, th, td {
            border: 1px solid #dddddd;
            text-align: left;
            padding: 8px;
          }
          th {
            background-color: #f8f9fa;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Transaction Failed</h1>
          <p>Hello ${username},</p>
          <p>We regret to inform you that your payment for the appointment with Dr. ${doctorName} could not be processed successfully.</p>
                   <p><strong>Transaction Number:</strong> ${merchantTransactionId}</p>
          <p><strong>Appointment Details:</strong></p>
          <table>
            <tr>
              <th>Treatment Name</th>
              <td>${AppointmentTemp.service.treatmentName}</td>
            </tr>
            <tr>
              <th>Specialty</th>
              <td>${AppointmentTemp.service.specialty}</td>
            </tr>
            <tr>
              <th>Appointment Date</th>
              <td>${AppointmentTemp.appointmentDate}</td>
            </tr>
            <tr>
              <th>Appointment Time</th>
              <td>${AppointmentTemp.appointmentTime}</td>
            </tr>
            <tr>
              <th>Fees</th>
              <td>₹${AppointmentTemp.service.fees}</td>
            </tr>
            <tr>
              <th>Platform Fee</th>
              <td>₹${AppointmentTemp.service.platformFee}</td>
            </tr>
            <tr>
              <th>Grand Total</th>
              <td>₹${AppointmentTemp.service.fees + AppointmentTemp.service.platformFee}</td>
            </tr>
          </table>
          <p>If you have any questions or would like assistance, please contact our support team.</p>
        </div>
      </body>
    </html>
  `;
};
