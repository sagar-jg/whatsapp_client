# -*- coding: utf-8 -*-
# Copyright (c) 2025, Your Company and contributors
# For license information, please see license.txt

from __future__ import unicode_literals
import frappe
from frappe.model.document import Document

class CallPermission(Document):
	"""
	Call Permission for users.
	This doctype can be managed locally or synced from backend.
	"""

	def validate(self):
		"""Validation before saving"""
		# Ensure user is unique
		if not self.is_new():
			return

		# Check if permission already exists for this user
		existing = frappe.db.get_value('Call Permission',
									   {'user': self.user, 'name': ['!=', self.name]},
									   'name')
		if existing:
			frappe.throw(f"Call Permission already exists for user {self.user}")

	def before_save(self):
		"""Update user name from User doctype"""
		if self.user:
			user_full_name = frappe.db.get_value('User', self.user, 'full_name')
			if user_full_name:
				self.user_name = user_full_name

@frappe.whitelist()
def get_user_permission(user=None):
	"""
	Get call permission for a user.
	If not specified, returns permission for current user.
	"""
	if not user:
		user = frappe.session.user

	permission = frappe.db.get_value('Call Permission',
									{'user': user, 'enabled': 1},
									['can_make_calls', 'can_receive_calls',
									 'max_daily_calls', 'max_call_duration',
									 'allowed_countries', 'blocked_numbers'],
									as_dict=True)

	if not permission:
		# Return default permission if not found
		return {
			'can_make_calls': False,
			'can_receive_calls': False,
			'max_daily_calls': 0,
			'max_call_duration': 0,
			'allowed_countries': '',
			'blocked_numbers': ''
		}

	return permission

@frappe.whitelist()
def check_call_allowed(customer_number, user=None):
	"""
	Check if user is allowed to call a specific number.
	Returns: {'allowed': True/False, 'reason': 'reason if not allowed'}
	"""
	if not user:
		user = frappe.session.user

	permission = get_user_permission(user)

	# Check if user can make calls
	if not permission.get('can_make_calls'):
		return {'allowed': False, 'reason': 'User does not have permission to make calls'}

	# Check blocked numbers
	blocked_numbers = permission.get('blocked_numbers', '')
	if blocked_numbers:
		blocked_list = [num.strip() for num in blocked_numbers.split(',')]
		if customer_number in blocked_list:
			return {'allowed': False, 'reason': 'This number is blocked'}

	# Check daily call limit
	max_daily_calls = permission.get('max_daily_calls', 0)
	if max_daily_calls > 0:
		# Count calls made today
		from frappe.utils import today
		calls_today = frappe.db.count('WhatsApp Call', {
			'owner': user,
			'initiated_at': ['>=', today()]
		})
		if calls_today >= max_daily_calls:
			return {'allowed': False, 'reason': f'Daily call limit reached ({max_daily_calls} calls)'}

	return {'allowed': True, 'reason': ''}
