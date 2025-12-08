// lib/utils/pdf-generator.ts
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface BookingData {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  eventVenue: string;
  eventDescription: string;
  durationInHours: number;
  speakersInfo: string;
  requesterName: string;
  requesterDepartment: string;
  contactEmail: string;
  contactPhone: string;
  requirements: {
    photography: boolean;
    videography: boolean;
    editingHighlights: boolean;
    editingFull: boolean;
  };
  additionalRequirements: string;
  permissions: {
    mediaUse: boolean;
    webUse: boolean;
    socialMedia: boolean;
  };
  status: string;
  createdAt: string;
  photographerAssigned?: string;
  videographerAssigned?: string;
  editorAssigned?: string;
}

export const generatePDF = async (booking: BookingData): Promise<Buffer> => {
  // Create HTML content
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: #f5f5f5;
          padding: 20px;
        }
        
        .container {
          max-width: 900px;
          margin: 0 auto;
          background: white;
          padding: 40px;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 3px solid #208080;
          padding-bottom: 20px;
        }
        
        .header h1 {
          color: #208080;
          font-size: 28px;
          margin-bottom: 5px;
        }
        
        .header p {
          color: #666;
          font-size: 12px;
        }
        
        .booking-id {
          text-align: center;
          background: #f0f0f0;
          padding: 10px;
          margin-bottom: 20px;
          border-radius: 4px;
          font-family: monospace;
          font-size: 11px;
          color: #333;
        }
        
        .status-badge {
          display: inline-block;
          padding: 8px 12px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 20px;
          text-align: center;
          width: 100%;
        }
        
        .status-pending { background: #fff3cd; color: #856404; }
        .status-approved { background: #d4edda; color: #155724; }
        .status-rejected { background: #f8d7da; color: #721c24; }
        .status-cancelled { background: #e2e3e5; color: #383d41; }
        
        .section {
          margin-bottom: 25px;
        }
        
        .section-title {
          background: #208080;
          color: white;
          padding: 10px 15px;
          margin-bottom: 15px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .content {
          padding: 0 5px;
        }
        
        .row {
          display: flex;
          gap: 20px;
          margin-bottom: 12px;
        }
        
        .col {
          flex: 1;
        }
        
        .col-full {
          flex: 100%;
        }
        
        .field-label {
          color: #666;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 4px;
          letter-spacing: 0.3px;
        }
        
        .field-value {
          color: #333;
          font-size: 12px;
          padding: 8px;
          background: #f9f9f9;
          border-left: 3px solid #208080;
          border-radius: 2px;
          line-height: 1.5;
          word-break: break-word;
        }
        
        .field-value.empty {
          color: #999;
          font-style: italic;
        }
        
        .services-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 8px;
        }
        
        .service-badge {
          background: #e8f5f4;
          color: #208080;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
          border: 1px solid #208080;
        }
        
        .permission-item {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
          font-size: 11px;
        }
        
        .permission-check {
          width: 16px;
          height: 16px;
          background: #208080;
          color: white;
          border-radius: 2px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 8px;
          font-size: 12px;
          font-weight: bold;
        }
        
        .permission-item.unchecked .permission-check {
          background: #ddd;
          color: #999;
        }
        
        .footer {
          border-top: 2px solid #e0e0e0;
          margin-top: 30px;
          padding-top: 15px;
          font-size: 10px;
          color: #999;
          text-align: center;
        }
        
        .generated-date {
          color: #666;
          font-size: 10px;
          margin-top: 10px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        {/* Header */}
        <div class="header">
          <h1>Event Booking Form</h1>
          <p>Photography & Videography Services Request</p>
        </div>
        
        <div class="booking-id">
          Booking ID: ${booking.id}
        </div>
        
        <div class="status-badge status-${booking.status.toLowerCase()}">
          Status: ${booking.status.toUpperCase()}
        </div>
        
        {/* Event Details Section */}
        <div class="section">
          <div class="section-title">📅 Event Details</div>
          <div class="content">
            <div class="row">
              <div class="col">
                <div class="field-label">Event Name</div>
                <div class="field-value">${booking.eventName || 'N/A'}</div>
              </div>
              <div class="col">
                <div class="field-label">Event Date</div>
                <div class="field-value">${booking.eventDate || 'N/A'}</div>
              </div>
            </div>
            
            <div class="row">
              <div class="col">
                <div class="field-label">Event Time</div>
                <div class="field-value">${booking.eventTime || 'N/A'}</div>
              </div>
              <div class="col">
                <div class="field-label">Duration</div>
                <div class="field-value">${booking.durationInHours} hour(s)</div>
              </div>
            </div>
            
            <div class="row">
              <div class="col-full">
                <div class="field-label">Event Venue</div>
                <div class="field-value">${booking.eventVenue || 'N/A'}</div>
              </div>
            </div>
            
            <div class="row">
              <div class="col-full">
                <div class="field-label">Event Description</div>
                <div class="field-value">${booking.eventDescription || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Services Section */}
        <div class="section">
          <div class="section-title">🎬 Services Required</div>
          <div class="content">
            <div class="services-grid">
              ${booking.requirements.photography ? '<div class="service-badge">✓ Photography</div>' : ''}
              ${booking.requirements.videography ? '<div class="service-badge">✓ Videography</div>' : ''}
              ${booking.requirements.editingHighlights ? '<div class="service-badge">✓ Editing (Highlights)</div>' : ''}
              ${booking.requirements.editingFull ? '<div class="service-badge">✓ Editing (Full)</div>' : ''}
            </div>
            ${!booking.requirements.photography && !booking.requirements.videography && !booking.requirements.editingHighlights && !booking.requirements.editingFull ? '<div class="field-value empty">No services selected</div>' : ''}
          </div>
        </div>
        
        {/* Speakers Info Section */}
        <div class="section">
          <div class="section-title">👥 Speakers & Participants</div>
          <div class="content">
            <div class="row">
              <div class="col-full">
                <div class="field-label">Speakers Information</div>
                <div class="field-value">${booking.speakersInfo || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Requester Details Section */}
        <div class="section">
          <div class="section-title">📋 Requester Information</div>
          <div class="content">
            <div class="row">
              <div class="col">
                <div class="field-label">Name</div>
                <div class="field-value">${booking.requesterName || 'N/A'}</div>
              </div>
              <div class="col">
                <div class="field-label">Department</div>
                <div class="field-value">${booking.requesterDepartment || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Contact Details Section */}
        <div class="section">
          <div class="section-title">📞 Contact Information</div>
          <div class="content">
            <div class="row">
              <div class="col">
                <div class="field-label">Email</div>
                <div class="field-value">${booking.contactEmail || 'N/A'}</div>
              </div>
              <div class="col">
                <div class="field-label">Phone</div>
                <div class="field-value">${booking.contactPhone || 'N/A'}</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Additional Requirements Section */}
        <div class="section">
          <div class="section-title">✏️ Additional Requirements</div>
          <div class="content">
            <div class="row">
              <div class="col-full">
                <div class="field-value">${booking.additionalRequirements || 'No additional requirements specified'}</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Permissions Section */}
        <div class="section">
          <div class="section-title">🔐 Permissions</div>
          <div class="content">
            <div class="permission-item ${booking.permissions.mediaUse ? '' : 'unchecked'}">
              <div class="permission-check">${booking.permissions.mediaUse ? '✓' : '✗'}</div>
              <span>Permission to use media for archival purposes</span>
            </div>
            <div class="permission-item ${booking.permissions.webUse ? '' : 'unchecked'}">
              <div class="permission-check">${booking.permissions.webUse ? '✓' : '✗'}</div>
              <span>Permission to use on college website</span>
            </div>
            <div class="permission-item ${booking.permissions.socialMedia ? '' : 'unchecked'}">
              <div class="permission-check">${booking.permissions.socialMedia ? '✓' : '✗'}</div>
              <span>Permission to share on social media</span>
            </div>
          </div>
        </div>
        
        {/* Staff Assignment (if approved) */}
        ${booking.status === 'Approved' ? `
          <div class="section">
            <div class="section-title">👨‍💼 Staff Assignment</div>
            <div class="content">
              ${booking.photographerAssigned ? `
                <div class="row">
                  <div class="col">
                    <div class="field-label">Photographer</div>
                    <div class="field-value">${booking.photographerAssigned}</div>
                  </div>
                </div>
              ` : ''}
              ${booking.videographerAssigned ? `
                <div class="row">
                  <div class="col">
                    <div class="field-label">Videographer</div>
                    <div class="field-value">${booking.videographerAssigned}</div>
                  </div>
                </div>
              ` : ''}
              ${booking.editorAssigned ? `
                <div class="row">
                  <div class="col">
                    <div class="field-label">Editor</div>
                    <div class="field-value">${booking.editorAssigned}</div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}
        
        {/* Footer */}
        <div class="footer">
          <p>This is an automatically generated booking confirmation document.</p>
          <p class="generated-date">Generated on: ${new Date().toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // Create canvas from HTML
  // Create a temporary container to render the HTML content
  const tempContainer = document.createElement('div');
  tempContainer.innerHTML = htmlContent;
  document.body.appendChild(tempContainer);

  const canvas = await html2canvas(tempContainer, {
    scale: 2,
    logging: false,
    useCORS: true,
    backgroundColor: '#ffffff'
  });

  // Remove the temporary container after rendering
  document.body.removeChild(tempContainer);

  // Create PDF
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const imgWidth = 210; // A4 width in mm
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  let heightLeft = imgHeight;
  let position = 0;

  // Add image to PDF (handle multiple pages if needed)
  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
  heightLeft -= 297; // A4 height in mm

  while (heightLeft >= 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= 297;
  }

  return Buffer.from(pdf.output('arraybuffer'));
};
