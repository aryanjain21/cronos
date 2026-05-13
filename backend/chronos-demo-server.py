#!/usr/bin/env python3
"""
Chronos Job Scheduler - Mock Backend Server (No External Dependencies)
A simplified demonstration server showing the Chronos API in action
Works with Python 3 only - NO external packages required!
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse
import json
import datetime
import base64
import hashlib

# Simple token generation without PyJWT
def generate_token(user_id, username):
    """Generate a simple token without PyJWT"""
    payload = f"{user_id}:{username}:{datetime.datetime.now().isoformat()}"
    return base64.b64encode(payload.encode()).decode()

def verify_token(token):
    """Verify and decode token"""
    try:
        payload = base64.b64decode(token.encode()).decode()
        parts = payload.split(':')
        if len(parts) >= 2:
            return {'user_id': int(parts[0]), 'username': parts[1]}
    except:
        pass
    return None

# In-memory storage
users = {}
jobs = {}
executions = {}
next_job_id = 1
next_exec_id = 1

class ChronosAPI(BaseHTTPRequestHandler):
    """HTTP Request handler for Chronos API"""

    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_GET(self):
        """Handle GET requests"""
        global next_exec_id
        path = urlparse(self.path).path
        query_params = parse_qs(urlparse(self.path).query)

        # CORS headers
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')

        if path == '/api/v3/api-docs':
            self.end_headers()
            self.wfile.write(json.dumps({
                "openapi": "3.0.0",
                "info": {
                    "title": "Chronos Job Scheduler API",
                    "version": "1.0.0",
                    "description": "Distributed Job Scheduling System"
                },
                "servers": [{"url": "http://localhost:8888/api"}],
                "paths": {
                    "/auth/register": {"post": {"summary": "Register user"}},
                    "/auth/login": {"post": {"summary": "Login user"}},
                    "/jobs": {"get": {"summary": "List jobs"}, "post": {"summary": "Create job"}},
                    "/jobs/statistics": {"get": {"summary": "Get statistics"}},
                    "/jobs/{id}/executions": {"get": {"summary": "Get execution history"}}
                }
            }).encode())

        elif path == '/api/swagger-ui.html':
            self.send_response(200)
            self.send_header('Content-type', 'text/html')
            self.end_headers()
            self.wfile.write(self.get_swagger_ui().encode())

        elif path.startswith('/api/jobs'):
            token = self.headers.get('Authorization', '').replace('Bearer ', '')
            payload = verify_token(token)

            if not payload:
                self.send_error(401, 'Unauthorized')
                return

            user_id = payload['user_id']

            if path == '/api/jobs':
                # List jobs
                user_jobs = [j for j in jobs.values() if j['user_id'] == user_id]
                self.end_headers()
                self.wfile.write(json.dumps({
                    "success": True,
                    "message": "Jobs retrieved successfully",
                    "data": {
                        "content": user_jobs,
                        "totalElements": len(user_jobs),
                        "totalPages": 1
                    }
                }).encode())

            elif '/executions' in path and '/statistics' not in path:
                # Execution history
                try:
                    job_id = int(path.split('/')[3])
                    job_execs = [e for e in executions.values() if e['job_id'] == job_id]
                    self.end_headers()
                    self.wfile.write(json.dumps({
                        "success": True,
                        "message": "Execution history retrieved",
                        "data": {"content": job_execs}
                    }).encode())
                except:
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Not found"}).encode())

            elif '/statistics' in path:
                user_jobs = [j for j in jobs.values() if j['user_id'] == user_id]
                self.end_headers()
                self.wfile.write(json.dumps({
                    "success": True,
                    "data": {
                        "totalJobs": len(user_jobs),
                        "scheduledJobs": len([j for j in user_jobs if j['status'] == 'SCHEDULED']),
                        "runningJobs": 0,
                        "completedJobs": len([j for j in user_jobs if j['status'] == 'COMPLETED']),
                        "failedJobs": 0
                    }
                }).encode())
            else:
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Not found"}).encode())
        else:
            self.send_error(404, 'Not found')

    def do_POST(self):
        """Handle POST requests"""
        global next_job_id, next_exec_id
        path = urlparse(self.path).path
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length) if content_length > 0 else b'{}'

        try:
            data = json.loads(body.decode())
        except:
            data = {}

        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()

        if path == '/api/auth/register':
            username = data.get('username', '')
            email = data.get('email', '')
            password = data.get('password', '')

            # Check if user exists
            for user in users.values():
                if user['username'] == username:
                    self.wfile.write(json.dumps({
                        "success": False,
                        "error": "Username already exists"
                    }).encode())
                    return

            user_id = len(users) + 1
            users[user_id] = {
                'id': user_id,
                'username': username,
                'email': email,
                'password': password
            }

            token = generate_token(user_id, username)

            self.wfile.write(json.dumps({
                "success": True,
                "message": "User registered successfully",
                "data": {
                    "token": token,
                    "username": username,
                    "email": email,
                    "userId": user_id
                }
            }).encode())

        elif path == '/api/auth/login':
            username = data.get('username', '')
            password = data.get('password', '')

            for user in users.values():
                if user['username'] == username and user['password'] == password:
                    token = generate_token(user['id'], username)

                    self.wfile.write(json.dumps({
                        "success": True,
                        "message": "Login successful",
                        "data": {
                            "token": token,
                            "username": user['username'],
                            "email": user['email'],
                            "userId": user['id']
                        }
                    }).encode())
                    return

            self.wfile.write(json.dumps({
                "success": False,
                "error": "Invalid credentials"
            }).encode())

        elif path == '/api/jobs':
            token = self.headers.get('Authorization', '').replace('Bearer ', '')
            payload = verify_token(token)

            if not payload:
                self.wfile.write(json.dumps({
                    "success": False,
                    "error": "Unauthorized"
                }).encode())
                return

            user_id = payload['user_id']

            job_id = next_job_id
            next_job_id += 1

            job = {
                'id': job_id,
                'user_id': user_id,
                'name': data.get('name', 'Unnamed Job'),
                'description': data.get('description', ''),
                'jobType': data.get('jobType', 'CUSTOM'),
                'jobPayload': data.get('jobPayload', '{}'),
                'status': 'SCHEDULED',
                'frequency': data.get('frequency', 'ONE_TIME'),
                'scheduledTime': data.get('scheduledTime'),
                'nextExecutionTime': data.get('scheduledTime'),
                'createdAt': datetime.datetime.now().isoformat(),
                'updatedAt': datetime.datetime.now().isoformat(),
                'totalExecutions': 0,
                'successfulExecutions': 0,
                'failedExecutions': 0,
                'maxRetries': data.get('maxRetries', 3),
                'retryCount': 0
            }
            jobs[job_id] = job

            # Create mock execution
            exec_id = next_exec_id
            next_exec_id += 1

            executions[exec_id] = {
                'id': exec_id,
                'jobId': job_id,
                'status': 'SUCCESS',
                'startedAt': datetime.datetime.now().isoformat(),
                'completedAt': datetime.datetime.now().isoformat(),
                'executionTimeMs': 1234,
                'output': f'{data.get("jobType", "CUSTOM")} job executed successfully',
                'retryAttempt': 0
            }

            job['totalExecutions'] = 1
            job['successfulExecutions'] = 1

            self.wfile.write(json.dumps({
                "success": True,
                "message": "Job created successfully",
                "data": job
            }).encode())

        else:
            self.wfile.write(json.dumps({"error": "Endpoint not found"}).encode())

    def do_PUT(self):
        """Handle PUT requests"""
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps({"success": True, "message": "Updated"}).encode())

    def do_DELETE(self):
        """Handle DELETE requests"""
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps({"success": True, "message": "Deleted"}).encode())

    def log_message(self, format, *args):
        """Suppress default logging"""
        pass

    def get_swagger_ui(self):
        """Return simple Swagger UI HTML"""
        return """
<!DOCTYPE html>
<html>
<head>
    <title>Chronos API - Swagger UI</title>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700">
    <style>
        html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }
        *, *:before, *:after { box-sizing: inherit; }
        body { margin:0; background: #fafafa; }
        h1 { margin: 0; padding: 20px; background: #1976D2; color: white; }
        .info { padding: 20px; margin: 20px; background: white; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .endpoints { padding: 20px; }
        .endpoint { background: white; margin: 10px 0; padding: 15px; border-left: 4px solid #1976D2; border-radius: 4px; }
        .method { display: inline-block; padding: 5px 10px; border-radius: 3px; font-weight: bold; margin-right: 10px; }
        .post { background: #49CC90; color: white; }
        .get { background: #61AFFE; color: white; }
        code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
    </style>
</head>
<body>
    <h1>🚀 Chronos Job Scheduler API</h1>

    <div class="info">
        <h2>Welcome to Chronos!</h2>
        <p>Distributed Job Scheduling System - Demo Server</p>
        <p><strong>Base URL:</strong> <code>http://localhost:8888/api</code></p>
    </div>

    <div class="endpoints">
        <h2>📋 Available Endpoints</h2>

        <div class="endpoint">
            <span class="method post">POST</span>
            <code>/auth/register</code>
            <p>Register a new user</p>
        </div>

        <div class="endpoint">
            <span class="method post">POST</span>
            <code>/auth/login</code>
            <p>Login and get authentication token</p>
        </div>

        <div class="endpoint">
            <span class="method get">GET</span>
            <code>/jobs</code>
            <p>List all jobs for current user</p>
        </div>

        <div class="endpoint">
            <span class="method post">POST</span>
            <code>/jobs</code>
            <p>Create a new job</p>
        </div>

        <div class="endpoint">
            <span class="method get">GET</span>
            <code>/jobs/statistics</code>
            <p>Get user job statistics</p>
        </div>

        <div class="endpoint">
            <span class="method get">GET</span>
            <code>/jobs/{id}/executions</code>
            <p>Get execution history for a job</p>
        </div>
    </div>

    <div class="info">
        <h2>🧪 Quick Test</h2>
        <p>Use the cURL commands in the terminal or import into Postman:</p>
        <pre><code>
# 1. Register
curl -X POST http://localhost:8888/api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{"username":"testuser","email":"test@example.com","password":"TestPassword123"}'

# 2. Login (save the token)
curl -X POST http://localhost:8888/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"username":"testuser","password":"TestPassword123"}'

# 3. Create Job (use token from step 2)
curl -X POST http://localhost:8888/api/jobs \\
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Test Job","jobType":"EMAIL","frequency":"DAILY"}'

# 4. List Jobs
curl -X GET http://localhost:8888/api/jobs \\
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# 5. Get Statistics
curl -X GET http://localhost:8888/api/jobs/statistics \\
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
        </code></pre>
    </div>
</body>
</html>
"""

if __name__ == '__main__':
    print("\n" + "╔" + "═"*62 + "╗")
    print("║" + " "*62 + "║")
    print("║" + "  Chronos Job Scheduler - Demo API Server".center(62) + "║")
    print("║" + "  (Python 3 only - No dependencies!)".center(62) + "║")
    print("║" + " "*62 + "║")
    print("╚" + "═"*62 + "╝\n")

    server = HTTPServer(('localhost', 8888), ChronosAPI)
    print("✅ Server running on http://localhost:8888\n")
    print("📊 Access the API at:")
    print("   → Swagger UI: http://localhost:8888/api/swagger-ui.html")
    print("   → API Base: http://localhost:8888/api")
    print("   → API Docs: http://localhost:8888/api/v3/api-docs\n")
    print("🧪 Quick Test Commands:")
    print("   1. Register user: POST /api/auth/register")
    print("   2. Login: POST /api/auth/login")
    print("   3. Create job: POST /api/jobs")
    print("   4. List jobs: GET /api/jobs")
    print("   5. Get statistics: GET /api/jobs/statistics\n")
    print("💡 Press Ctrl+C to stop the server\n")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n\n✅ Server stopped gracefully")
        server.server_close()

