/**
 * Janus WebRTC Client - Placeholder
 *
 * This is a placeholder for the Janus WebRTC client.
 * The actual Janus.js library and AudioBridge integration will be added later.
 *
 * For now, the call interface will work in "demo mode" without actual WebRTC.
 *
 * @version 2.0.0 (Two-App Architecture)
 */

class JanusCallClient {
	constructor(config = {}) {
		this.config = config;
		this.state = {
			state: 'idle',
			isMuted: false,
			duration: 0
		};
		this.eventHandlers = {};

		console.warn('JanusCallClient: Placeholder mode - actual Janus.js library not loaded');
	}

	async connect(roomId) {
		console.log('JanusCallClient: Simulating connection to room', roomId);

		// Simulate connection
		setTimeout(() => {
			this.state.state = 'active';
			this.emit('onStateChange', { oldState: 'connecting', newState: 'active' });
		}, 2000);
	}

	toggleMute() {
		this.state.isMuted = !this.state.isMuted;
		console.log('JanusCallClient: Mute toggled:', this.state.isMuted);
	}

	endCall() {
		this.state.state = 'ended';
		console.log('JanusCallClient: Call ended');
	}

	getState() {
		return this.state;
	}

	on(event, handler) {
		this.eventHandlers[event] = handler;
	}

	emit(event, data) {
		if (this.eventHandlers[event]) {
			this.eventHandlers[event](data);
		}
	}
}

console.log('JanusCallClient (Placeholder) loaded');
