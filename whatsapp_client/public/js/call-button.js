/**
 * WhatsApp Call Button Integration
 * Adds "WhatsApp Call" button to CRM Lead, Contact forms
 * Opens call dialog popup (not a page)
 *
 * @version 2.0.0 (Two-App Architecture)
 */

// Add WhatsApp Call button to CRM Lead form
frappe.ui.form.on('CRM Lead', {
	refresh: function(frm) {
		// Check if phone number exists
		if (frm.doc.phone || frm.doc.mobile_no) {
			// Add WhatsApp Call button
			frm.add_custom_button(__('WhatsApp Call'), function() {
				const phoneNumber = frm.doc.mobile_no || frm.doc.phone;
				if (!phoneNumber) {
					frappe.msgprint(__('No phone number found for this lead'));
					return;
				}

				// Show call dialog popup
				window.whatsappCallInterface.showCallDialog(phoneNumber, {
					doctype: 'CRM Lead',
					docname: frm.doc.name,
					lead_name: frm.doc.lead_name,
					metadata: {
						lead_status: frm.doc.status,
						lead_source: frm.doc.source,
						company: frm.doc.company_name
					}
				});
			}, __('Actions'));

			// Add WhatsApp icon to button
			setTimeout(() => {
				frm.page.btn_secondary.find('.btn:contains("WhatsApp Call")').prepend(
					'<i class="fa fa-whatsapp" style="margin-right: 5px;"></i>'
				);
			}, 100);
		}

		// Show call history button
		if (frm.doc.name) {
			_show_call_history_button(frm);
		}
	}
});

// Add WhatsApp Call button to Contact form
frappe.ui.form.on('Contact', {
	refresh: function(frm) {
		// Check if phone number exists
		if (frm.doc.phone || frm.doc.mobile_no) {
			// Add WhatsApp Call button
			frm.add_custom_button(__('WhatsApp Call'), function() {
				const phoneNumber = frm.doc.mobile_no || frm.doc.phone;
				if (!phoneNumber) {
					frappe.msgprint(__('No phone number found for this contact'));
					return;
				}

				// Show call dialog popup
				window.whatsappCallInterface.showCallDialog(phoneNumber, {
					doctype: 'Contact',
					docname: frm.doc.name,
					contact_name: frm.doc.first_name + ' ' + (frm.doc.last_name || ''),
					metadata: {
						email: frm.doc.email_id,
						company: frm.doc.company_name
					}
				});
			}, __('Actions'));

			// Add WhatsApp icon to button
			setTimeout(() => {
				frm.page.btn_secondary.find('.btn:contains("WhatsApp Call")').prepend(
					'<i class="fa fa-whatsapp" style="margin-right: 5px;"></i>'
				);
			}, 100);
		}

		// Show call history button
		if (frm.doc.name) {
			_show_call_history_button(frm);
		}
	}
});

/**
 * Show call history button
 */
function _show_call_history_button(frm) {
	frm.add_custom_button(__('Call History'), function() {
		_show_call_history_dialog(frm);
	}, __('View'));

	// Add history icon
	setTimeout(() => {
		frm.page.btn_secondary.find('.btn:contains("Call History")').prepend(
			'<i class="fa fa-history" style="margin-right: 5px;"></i>'
		);
	}, 100);
}

/**
 * Show call history dialog
 */
async function _show_call_history_dialog(frm) {
	// Get settings
	let settings;
	try {
		const response = await frappe.call({
			method: 'frappe.client.get_single',
			args: {
				doctype: 'WhatsApp Client Settings'
			}
		});
		settings = response.message;
	} catch (e) {
		frappe.msgprint(__('Please configure WhatsApp Client Settings first'));
		return;
	}

	// Fetch call history from backend
	try {
		const response = await fetch(`${settings.backend_url}/api/method/whatsapp_calling.whatsapp_calling.api.client.get_call_history?limit=20`, {
			method: 'GET',
			headers: {
				'X-API-Key': settings.api_key
			}
		});

		const data = await response.json();

		if (!data.success || !data.calls || data.calls.length === 0) {
			frappe.msgprint(__('No call history found'));
			return;
		}

		// Render call history table
		let html = '<table class="table table-bordered call-history-table">';
		html += '<thead><tr><th>Date</th><th>Number</th><th>Duration</th><th>Status</th></tr></thead>';
		html += '<tbody>';

		data.calls.forEach(call => {
			const date = frappe.datetime.str_to_user(call.initiated_at);
			const duration = _format_duration(call.duration_seconds);
			const status = _get_status_badge(call.status);

			html += `
				<tr>
					<td>${date}</td>
					<td>${call.customer_number}</td>
					<td>${duration}</td>
					<td>${status}</td>
				</tr>
			`;
		});

		html += '</tbody></table>';

		// Show dialog
		const d = new frappe.ui.Dialog({
			title: __('Call History'),
			size: 'large',
			fields: [
				{
					fieldtype: 'HTML',
					fieldname: 'call_history',
					options: html
				}
			]
		});

		d.show();

	} catch (error) {
		console.error('Failed to fetch call history:', error);
		frappe.msgprint(__('Failed to fetch call history'));
	}
}

/**
 * Format call duration
 */
function _format_duration(seconds) {
	if (!seconds) return '--';

	const minutes = Math.floor(seconds / 60);
	const secs = seconds % 60;

	if (minutes > 0) {
		return `${minutes}m ${secs}s`;
	}
	return `${secs}s`;
}

/**
 * Get status badge HTML
 */
function _get_status_badge(status) {
	const statusColors = {
		'Answered': 'green',
		'Ended': 'green',
		'In Progress': 'blue',
		'Failed': 'red',
		'Initiated': 'orange',
		'Ringing': 'orange',
		'No Answer': 'gray',
		'Declined': 'gray'
	};

	const color = statusColors[status] || 'gray';

	return `<span class="indicator-pill ${color}">${status}</span>`;
}

// Initialize on page load
$(document).ready(function() {
	console.log('WhatsApp Call Button integration loaded (Two-App Architecture)');
});
