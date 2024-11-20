export const appointmentCompletedTemplate = (data) => {
  const dob = data.user.dob ? new Date(data.user.dob) : null;
  const dobString = dob ? dob.toISOString().split("T")[0] : "N/A"; // Default if no dob is available

  const followUpDate = data.treatmentDetails.followUpDate ? new Date(data.treatmentDetails.followUpDate) : null;
  const followUpDateString = followUpDate ? followUpDate.toISOString().split("T")[0] : "N/A"; // Default if no follow-up date

  const testPrescribed = Array.isArray(data.treatmentDetails.testPrescribed) ? data.treatmentDetails.testPrescribed : [];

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
              color: #2273ce;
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
              background-color: #2273ce;
              border-radius: 4px;
              text-decoration: none;
              margin-top: 20px;
              transition: background-color 0.3s;
            }
            .button:hover {
              background-color: #2273ce;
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
            .section-title {
              background-color: #2273ce;
              color: #ffffff;
              padding: 10px;
              font-size: 16px;
              font-weight: bold;
              margin-top: 30px;
              text-align: left;
            }
            .thanks-message {
              margin-top: 40px;
              font-size: 18px;
              color: #2273ce;
              font-weight: bold;
              text-align: center;
              padding: 10px 0;
            }
              a {
    color: #ffffff; /* This will make the text inside the link white */
  }
      .button.rate {
    color: white; /* Ensure the text inside the button is white */
    text-decoration: none; /* Remove underline if any */
  }
  .button.rate:hover {
    background-color: #1d65b9; /* Make the hover color darker if needed */
  }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Appointment Completed Successfully</h1>
            <p>Hello ${data.user.name},</p>
            <p>We are pleased to inform you that your appointment with Dr. ${data.doctor.name} has been completed successfully.</p>
  
            <div class="section-title">Patient Information</div>
            <table>
              <tr>
                <th>Name</th>
                <td>${data.user.name}</td>
              </tr>
              <tr>
                <th>Birthday</th>
                <td>${dobString}</td>
              </tr>
              <tr>
                <th>Gender</th>
                <td>${data.user.gender || "N/A"}</td>
              </tr>
              <tr>
                <th>Email</th>
                <td>${data.user.email || "N/A"}</td>
              </tr>
              <tr>
                <th>Phone</th>
                <td>${data.user.mobile || "N/A"}</td>
              </tr>
            </table>
  
            <div class="section-title">Appointment Details</div>
            <table>
              <tr>
                <th>Appointment Number</th>
                <td>${data.appointment.appointmentNumber || "N/A"}</td>
              </tr>
              <tr>
                <th>Date</th>
                <td>${data.appointment.appointmentDate || "N/A"}</td>
              </tr>
              <tr>
                <th>Time</th>
                <td>${data.appointment.appointmentTime || "N/A"}</td>
              </tr>
              <tr>
                <th>Treatment</th>
                <td>${data.appointment.service.treatmentName || "N/A"}</td>
              </tr>
              <tr>
                <th>Specialty</th>
                <td>${data.appointment.service.specialty || "N/A"}</td>
              </tr>
            </table>
  
            <div class="section-title">Medications Prescribed</div>
            <table>
              <tr>
                <th>Medicine Name</th>
                <th>Dose</th>
                <th>Routine</th>
                <th>Duration</th>
              </tr>
              ${data.treatmentDetails.medications
                .map(
                  (med) => `  
                <tr>
                  <td>${med.name || "N/A"}</td>
                  <td>${med.dose || "N/A"}</td>
                  <td>${med.routine || "N/A"}</td>
                  <td>${med.duration || "N/A"} days</td>
                </tr>
              `
                )
                .join("")}
            </table>
  
            <div class="section-title">Tests Prescribed</div>
            <table>
              <tr>
                <th>Test Name</th>
              </tr>
              ${
                testPrescribed.length > 0
                  ? testPrescribed
                      .map(
                        (test) => `  
                <tr>
                  <td>${test || "N/A"}</td>
                </tr>
              `
                      )
                      .join("")
                  : "<tr><td>No tests prescribed</td></tr>"
              }
            </table>
  
            <div class="section-title">Transaction Details</div>
            <table>
              <tr>
                <th>Transaction ID</th>
                <td>${data.transactionDetails.txnId || "N/A"}</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>${data.transactionDetails.methodRes?.data?.state || "N/A"}</td>
              </tr>
              <tr>
                <th>Amount</th>
                <td>₹${(data.transactionDetails.amount / 100).toFixed(2) || "0.00"}</td>
              </tr>
              <tr>
                <th>Payment Method</th>
                <td>${data.transactionDetails.paymentMethod || "N/A"}</td>
              </tr>
            </table>
  
            <div class="section-title">Payment Details</div>
            <table>
              <tr>
                <th>Fees</th>
                <td>₹${data.appointment.service.fees || 0}</td>
              </tr>
              <tr>
                <th>Platform Fee</th>
                <td>₹${data.appointment.service.platformFee || 0}</td>
              </tr>
              <tr>
                <th>Total Amount</th>
                <td>₹${data.appointment.service.fees + data.appointment.service.platformFee || 0}</td>
              </tr>
            </table>
  
            <div class="section-title">Disease Name and Symptoms</div>
            <table>
              <tr>
                <th>Disease Name</th>
                <td>${data.treatmentDetails.diseaseName || "N/A"}</td>
              </tr>
              <tr>
                <th>Symptoms</th>
                <td>${data.treatmentDetails.symptoms || "N/A"}</td>
              </tr>
            </table>
  
            <div class="section-title">Follow-up Details</div>
            <table>
              <tr>
                <th>Follow-up Date</th>
                <td>${followUpDateString}</td>
              </tr>
              <tr>
                <th>Notes</th>
                <td>${data.treatmentDetails.notes || "N/A"}</td>
              </tr>
            </table>
  
            <div class="thanks-message">
              <p>Thank you for choosing our services. We wish you a speedy recovery!</p>
              <p>Please don't forget to rate Dr. ${data.doctor.name}. Click the link below to provide your feedback:</p>
              <a href="https://clinic-care-three.vercel.app/user/doctor-rating/${data.doctorId}" class="button rate" target="_blank">Rate Doctor</a>
            </div>
          </div>
        </body>
      </html>
    `;
};

export const appointmentRejectTemplate = (data) => {
  console.log(data);
  const dob = data.treatment.userId.dob ? new Date(data.treatment.userId.dob) : null;
  const dobString = dob ? dob.toISOString().split("T")[0] : "N/A";

  // Extract appointment details from AppData
  const appointment = data.AppData;
  const transaction = data.treatment.transactionId; // Updated to use data.treatment.transactionId
  const doctor = data.AppData.doctorId;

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
                color: #ffffff;
                background-color: #e74c3c;
                border-radius: 4px;
                text-decoration: none;
                margin-top: 20px;
                transition: background-color 0.3s;
              }
              .button:hover {
                background-color: #c0392b;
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
              .section-title {
                background-color: #e74c3c;
                color: #ffffff;
                padding: 10px;
                font-size: 16px;
                font-weight: bold;
                margin-top: 30px;
                text-align: left;
              }
              .thanks-message {
                margin-top: 40px;
                font-size: 18px;
                color: #e74c3c;
                font-weight: bold;
                text-align: center;
                padding: 10px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Appointment Rejected</h1>
              <p>Hello ${data.treatment.userId.name},</p>
              <p>We regret to inform you that your appointment with Dr. ${doctor.name} scheduled for ${appointment.appointmentDate} has been rejected.</p>
    
              <div class="section-title">Patient Information</div>
              <table>
                <tr>
                  <th>Name</th>
                  <td>${data.treatment.userId.name}</td>
                </tr>
                <tr>
                  <th>Birthday</th>
                  <td>${dobString}</td>
                </tr>
                <tr>
                  <th>Gender</th>
                  <td>${data.treatment.userId.gender || "N/A"}</td>
                </tr>
                <tr>
                  <th>Email</th>
                  <td>${data.treatment.userId.email || "N/A"}</td>
                </tr>
                <tr>
                  <th>Phone</th>
                  <td>${data.treatment.userId.mobile || "N/A"}</td>
                </tr>
              </table>
    
              <div class="section-title">Appointment Details</div>
              <table>
                <tr>
                  <th>Appointment Number</th>
                  <td>${appointment.appointmentNumber || "N/A"}</td>
                </tr>
                <tr>
                  <th>Date</th>
                  <td>${appointment.appointmentDate || "N/A"}</td>
                </tr>
                <tr>
                  <th>Time</th>
                  <td>${appointment.appointmentTime || "N/A"}</td>
                </tr>
                <tr>
                  <th>Treatment</th>
                  <td>${appointment.service.treatmentName || "N/A"}</td>
                </tr>
                <tr>
                  <th>Specialty</th>
                  <td>${appointment.service.specialty || "N/A"}</td>
                </tr>
              </table>
  
              <div class="section-title">Transaction Details</div>
              <table>
                <tr>
                  <th>Transaction ID</th>
                  <td>${transaction.txnId || "N/A"}</td> <!-- Updated to use data.treatment.transactionId -->
                </tr>
                <tr>
                  <th>Status</th>
                  <td>${transaction.methodRes?.data?.state || "N/A"}</td> <!-- Updated to use data.treatment.transactionId -->
                </tr>
                <tr>
                  <th>Amount</th>
                 <td>₹${(transaction.amount / 100).toFixed(2) || "0.00"}</td> <!-- Updated to use data.treatment.transactionId -->
                </tr>
                <tr>
                  <th>Payment Method</th>
                  <td>${transaction.paymentMethod || "N/A"}</td> <!-- Updated to use data.treatment.transactionId -->
                </tr>
              </table>
    
              <div class="section-title">Payment Details</div>
              <table>
                <tr>
                  <th>Fees</th>
                  <td>₹${appointment.service.fees || 0}</td>
                </tr>
                <tr>
                  <th>Platform Fee</th>
                  <td>₹${appointment.service.platformFee || 0}</td>
                </tr>
                <tr>
                  <th>Total Amount</th>
                  <td>₹${appointment.service.fees + appointment.service.platformFee || 0}</td>
                </tr>
              </table>
    
              <div class="thanks-message">
                <p>Thank you for choosing our services. If you have any questions or need further assistance, feel free to contact us.</p>
              </div>
            </div>
          </body>
        </html>
    `;
};

export const sendPaymentUrlTemplate = (data) => {
  const appointment = data.AppData;
  const doctor = data.AppData.doctorId;

  const emailTemplate = `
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
            color: #27ae60;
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
            background-color: #27ae60;
            border-radius: 4px;
            text-decoration: none;
            margin-top: 20px;
            transition: background-color 0.3s;
          }
          .button:hover {
            background-color: #2ecc71;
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
          .section-title {
            background-color: #27ae60;
            color: #ffffff;
            padding: 10px;
            font-size: 16px;
            font-weight: bold;
            margin-top: 30px;
            text-align: left;
          }
          .thanks-message {
            margin-top: 40px;
            font-size: 18px;
            color: #27ae60;
            font-weight: bold;
            text-align: center;
            padding: 10px 0;
          }

          .button {
    display: inline-block;
    padding: 12px 24px;
    font-size: 16px;
    color: #ffffff; /* Ensure the text inside the button is white */
    background-color: #27ae60;
    border-radius: 4px;
    text-decoration: none;
    margin-top: 20px;
    transition: background-color 0.3s;
  }
  .button:hover {
    background-color: #2ecc71;
  }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Appointment Booking Confirmation</h1>
          <p>Hello ${data.treatment.userId.name},</p>
          <p>Your appointment with Dr. ${doctor.name} has been successfully booked. Please find the payment details below to confirm your appointment.</p>

          <div class="section-title">Appointment Details</div>
          <table>
            <tr>
              <th>Service</th>
              <td>${appointment.service.treatmentName || "N/A"}</td>
            </tr>
            <tr>
              <th>Doctor</th>
              <td>${doctor.name || "N/A"}</td>
            </tr>
            <tr>
              <th>Clinic</th>
              <td>${appointment.clinicName || "N/A"}</td>
            </tr>
            <tr>
              <th>Fees</th>
              <td>₹${appointment.service.fees || 0}</td>
            </tr>
            <tr>
              <th>Platform Fee</th>
              <td>₹${appointment.service.platformFee || 0}</td>
            </tr>
            <tr>
              <th>Total</th>
              <td>₹${appointment.service.fees + appointment.service.platformFee || 0}</td>
            </tr>
          </table>

          <p>Please pay the amount for the fees so that Dr. ${doctor.name} can provide you with the necessary medication.</p>

          <a href="${data.paymentUrl}" class="button">Pay Now</a>

          <div class="footer">
            <p>If you do not belong to this booking, please ignore this email.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return emailTemplate;
};
