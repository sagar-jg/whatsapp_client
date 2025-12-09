/**
 * WhatsApp Call Interface
 * Browser-based calling interface using Frappe Dialog (popup modal)
 * Calls REMOTE backend APIs (not local)
 *
 * @version 2.0.0 (Two-App Architecture)
 */

class WhatsAppCallInterface {
	constructor() {
		this.janusClient = null;
		this.currentDialog = null;
		this.callLogId = null;
		this.toNumber = null;
		this.settings = null;
		this.timerInterval = null;
		this.startTime = null;
	}

	/**
	 * Get backend settings
	 */
	async getSettings() {
		if (this.settings) {
			return this.settings;
		}

		return new Promise((resolve, reject) => {
			frappe.call({
				method: 'frappe.client.get_single',
				args: {
					doctype: 'WhatsApp Client Settings'
				},
				callback: (r) => {
					if (r.message) {
						this.settings = r.message;
						resolve(this.settings);
					} else {
						frappe.msgprint(__('Please configure WhatsApp Client Settings first'));
						reject('Settings not configured');
					}
				}
			});
		});
	}

	/**
	 * Show call dialog popup (modal)
	 */
	async showCallDialog(phoneNumber, context = {}) {
		this.toNumber = phoneNumber;

		// Get settings
		try {
			await this.getSettings();
		} catch (e) {
			return;
		}

		// Create Frappe Dialog (popup modal)
		this.currentDialog = new frappe.ui.Dialog({
			title: __('WhatsApp Call'),
			size: 'small',
			static: true,
			fields: [
				{
					fieldtype: 'HTML',
					fieldname: 'call_interface_html'
				}
			],
			primary_action_label: __('End Call'),
			primary_action: () => {
				this.endCall();
			}
		});

		// Render initial UI
		this._updateCallUI('initiating', phoneNumber);

		this.currentDialog.show();

		// Start call
		setTimeout(() => {
			this.initiateCall(phoneNumber, context);
		}, 500);
	}

	/**
	 * Initiate call via REMOTE backend API
	 */
	async initiateCall(phoneNumber, context = {}) {
		try {
			// Request microphone permission
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			stream.getTracks().forEach(track => track.stop()); // Stop preview

			// Call REMOTE backend API
			const response = await fetch(`${this.settings.backend_url}/api/method/whatsapp_calling.whatsapp_calling.api.client.create_call`, {
				method: 'POST',
				headers: {
					'X-API-Key': this.settings.api_key,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					to_number: phoneNumber,
					reference_doctype: context.doctype || null,
					reference_name: context.docname || null,
					metadata: context.metadata || {}
				})
			});

			const data = await response.json();

			if (!data.success) {
				throw new Error(data.error || 'Failed to create call');
			}

			this.callLogId = data.call_log_id;

			// Update UI to ringing
			this._updateCallUI('ringing', phoneNumber);

			// Initialize Janus client (connects to vendor's Janus server)
			if (typeof JanusCallClient !== 'undefined') {
				this.janusClient = new JanusCallClient({
					janusServer: data.janus_url,
					janusToken: data.janus_token,
					roomId: data.room_id
				});

				// Start timer when call connects
				this.janusClient.on('onStateChange', (stateData) => {
					if (stateData.newState === 'active') {
						this._updateCallUI('active', phoneNumber);
						this.startTimer();
					}
				});

				await this.janusClient.connect(data.room_id);
			} else {
				// No Janus library - simulate for testing
				console.warn('JanusCallClient not loaded. Call interface is in demo mode.');
				setTimeout(() => {
					this._updateCallUI('active', phoneNumber);
					this.startTimer();
				}, 2000);
			}

		} catch (error) {
			console.error('Call initiation error:', error);
			frappe.msgprint(__('Failed to initiate call: {0}', [error.message]));
			if (this.currentDialog) {
				this.currentDialog.hide();
			}
		}
	}

	/**
	 * End call
	 */
	async endCall() {
		if (this.timerInterval) {
			clearInterval(this.timerInterval);
		}

		const duration = this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0;

		// Update backend
		if (this.callLogId && this.settings) {
			try {
				await fetch(`${this.settings.backend_url}/api/method/whatsapp_calling.whatsapp_calling.api.client.update_call`, {
					method: 'POST',
					headers: {
						'X-API-Key': this.settings.api_key,
						'Content-Type': 'application/json'
					},
					body: JSON.stringify({
						call_log_id: this.callLogId,
						status: 'Ended'
					})
				});
			} catch (e) {
				console.error('Failed to update call:', e);
			}
		}

		// Disconnect Janus
		if (this.janusClient) {
			this.janusClient.endCall();
		}

		// Update UI
		this._updateCallUI('ended', this.toNumber, duration);

		// Close dialog after 2 seconds
		setTimeout(() => {
			if (this.currentDialog) {
				this.currentDialog.hide();
			}
		}, 2000);
	}

	/**
	 * Toggle mute
	 */
	toggleMute() {
		if (this.janusClient) {
			this.janusClient.toggleMute();
			const isMuted = this.janusClient.getState().isMuted;

			// Update mute button
			const btn = this.currentDialog.$wrapper.find('#mute-btn');
			if (isMuted) {
				btn.text(__('Unmute')).addClass('btn-warning');
			} else {
				btn.text(__('Mute')).removeClass('btn-warning');
			}
		}
	}

	/**
	 * Start call duration timer
	 */
	startTimer() {
		this.startTime = Date.now();
		this.timerInterval = setInterval(() => {
			const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
			const minutes = Math.floor(elapsed / 60);
			const seconds = elapsed % 60;
			const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

			this.currentDialog.$wrapper.find('.call-timer').text(timeStr);
		}, 1000);
	}

	/**
	 * Update call UI based on state
	 */
	_updateCallUI(state, phoneNumber, duration = null) {
		if (!this.currentDialog) return;

		let html = '';
		let statusText = '';
		let statusColor = '#888';
		let showControls = false;

		switch (state) {
			case 'initiating':
				statusText = __('Initiating call...');
				statusColor = '#ffa500';
				html = `
					<div class="call-interface">
						<div class="call-avatar">
							<div class="avatar avatar-large">
								<div class="standard-image" style="background-color: ${statusColor}">
									<i class="fa fa-phone"></i>
								</div>
							</div>
						</div>
						<div class="call-number">${phoneNumber}</div>
						<div class="call-status" style="color: ${statusColor}">${statusText}</div>
					</div>
				`;
				break;

			case 'ringing':
				statusText = __('Ringing...');
				statusColor = '#25D366';
				html = `
					<div class="call-interface">
						<div class="call-avatar">
							<div class="avatar avatar-large">
								<div class="standard-image pulse" style="background-color: ${statusColor}">
									<i class="fa fa-phone"></i>
								</div>
							</div>
						</div>
						<div class="call-number">${phoneNumber}</div>
						<div class="call-status" style="color: ${statusColor}">${statusText}</div>
					</div>
				`;
				break;

			case 'active':
				statusText = __('Call in progress');
				statusColor = '#25D366';
				showControls = true;
				html = `
					<div class="call-interface">
						<div class="call-avatar">
							<div class="avatar avatar-large">
								<div class="standard-image" style="background-color: ${statusColor}">
									<i class="fa fa-phone"></i>
								</div>
							</div>
						</div>
						<div class="call-number">${phoneNumber}</div>
						<div class="call-timer">00:00</div>
						<div class="call-controls">
							<button class="btn btn-default" id="mute-btn">${__('Mute')}</button>
						</div>
					</div>
				`;
				break;

			case 'ended':
				statusText = duration ? __('Call ended - {0}s', [duration]) : __('Call ended');
				statusColor = '#6c757d';
				html = `
					<div class="call-interface">
						<div class="call-avatar">
							<div class="avatar avatar-large">
								<div class="standard-image" style="background-color: ${statusColor}">
									<i class="fa fa-phone-slash"></i>
								</div>
							</div>
						</div>
						<div class="call-number">${phoneNumber}</div>
						<div class="call-status" style="color: ${statusColor}">${statusText}</div>
					</div>
				`;
				break;
		}

		this.currentDialog.fields_dict.call_interface_html.$wrapper.html(html);

		// Attach event listeners
		if (showControls) {
			this.currentDialog.$wrapper.find('#mute-btn').on('click', () => this.toggleMute());
		}
	}
}

// Initialize global instance
window.whatsappCallInterface = new WhatsAppCallInterface();

console.log('WhatsApp Call Interface loaded (Two-App Architecture)');
