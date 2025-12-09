# -*- coding: utf-8 -*-
# Copyright (c) 2025, Your Company and contributors
# For license information, please see license.txt

from __future__ import unicode_literals
import frappe
from frappe.model.document import Document


class WhatsAppClientSettings(Document):
	"""WhatsApp Client Settings - Configuration for backend connection"""

	def validate(self):
		"""Validate backend URL format"""
		if self.backend_url:
			# Remove trailing slash
			self.backend_url = self.backend_url.rstrip('/')

			# Validate URL format
			if not self.backend_url.startswith(('http://', 'https://')):
				frappe.throw('Backend URL must start with http:// or https://')

	def sync_waba_status(self):
		"""Sync WABA status from backend"""
		if not self.backend_url or not self.api_key:
			return

		try:
			import requests

			# Call backend API
			api_key = self.get_password('api_key')
			response = requests.get(
				f"{self.backend_url}/api/method/whatsapp_calling.whatsapp_calling.api.client.waba_status",
				headers={'X-API-Key': api_key},
				timeout=10
			)

			if response.status_code == 200:
				data = response.json()

				if data.get('success'):
					self.connection_status = 'Connected'

					if data.get('connected'):
						self.waba_status = 'Connected'
						self.waba_phone = data.get('phone_number')
						self.waba_business_name = data.get('business_name')
						self.waba_quality_rating = data.get('quality_rating')
						self.messaging_limit = data.get('messaging_limit')
						self.calls_made = data.get('calls_made', 0)
						self.messages_sent = data.get('messages_sent', 0)
					else:
						self.waba_status = 'Not Connected'
				else:
					self.connection_status = 'Error'
					self.waba_status = 'Not Connected'

				self.last_sync = frappe.utils.now()
				self.save(ignore_permissions=True)

		except Exception as e:
			frappe.log_error(frappe.get_traceback(), 'WABA Status Sync Error')
			self.connection_status = 'Error'
			self.waba_status = 'Error'
			self.save(ignore_permissions=True)
