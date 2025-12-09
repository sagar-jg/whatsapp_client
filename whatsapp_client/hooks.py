from . import __version__ as app_version

app_name = "whatsapp_client"
app_title = "WhatsApp Client"
app_publisher = "Your Company"
app_description = "WhatsApp Calling Client - Browser-based calling interface for agents"
app_icon = "octicon octicon-device-mobile"
app_color = "#25D366"
app_email = "support@example.com"
app_license = "MIT"
app_version = app_version

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
app_include_css = [
	"/assets/whatsapp_client/css/calling.css"
]

app_include_js = [
	"/assets/whatsapp_client/js/janus-client.js",
	"/assets/whatsapp_client/js/call-interface.js",
	"/assets/whatsapp_client/js/call-button.js"
]

# include js in doctype views
doctype_js = {
	"CRM Lead": "public/js/call-button.js",
	"Contact": "public/js/call-button.js"
}

# Installation
# ------------

# after_install = "whatsapp_client.install.after_install"

# Desk Notifications
# ------------------

# notification_config = "whatsapp_client.notifications.get_notification_config"

# Permissions
# -----------

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }

# Document Events
# ---------------

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
#	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"whatsapp_client.tasks.all"
# 	],
# 	"daily": [
# 		"whatsapp_client.tasks.daily"
# 	],
# }

# Testing
# -------

# before_tests = "whatsapp_client.install.before_tests"

# Overriding Methods
# ------------------------------

# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "whatsapp_client.event.get_events"
# }
