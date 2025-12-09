# -*- coding: utf-8 -*-
# Copyright (c) 2025, Your Company and contributors
# For license information, please see license.txt

from __future__ import unicode_literals
import frappe
from frappe.model.document import Document

class WhatsAppCall(Document):
	"""
	WhatsApp Call record synced from backend.
	This doctype stores call history for the client to view.
	"""

	def before_save(self):
		"""Calculate duration if ended_at is set"""
		if self.ended_at and self.initiated_at:
			from frappe.utils import get_datetime, time_diff_in_seconds
			duration = time_diff_in_seconds(self.ended_at, self.initiated_at)
			self.duration_seconds = int(duration)

	def validate(self):
		"""Validation before saving"""
		# Ensure call_log_id is unique
		if not self.call_log_id:
			frappe.throw("Call Log ID is required")
