
# JobTrackr

A full-stack job application tracker. Register, log in, and keep track of every job you apply to, with its status (Applied, Interview, Offer, Rejected). Deployed on AWS EC2.

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](IMG_20261203_121823.jpg) | ![Dashboard](IMG_20261203_123651.jpg) |

| Jobs list | Served through Nginx |
|---|---|
| ![Jobs](Screenshot_20261203_123245.jpg) | ![Nginx](IMG_20261203_191513.jpg) |

## Features

- User registration and login with JWT authentication
- Passwords stored as bcrypt hashes
- Add, edit and delete job applications
- Filter jobs by status and see a count per status
- Each user sees only their own jobs

## Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript
- **Backend:** Node.js, Express
- **Database:** MariaDB (MySQL compatible)
- **Server:** AWS EC2 (Amazon Linux 2023), Nginx reverse proxy, systemd service

## Architecture

```
Browser --> Nginx (port 80) --> Node.js / Express (port 3000) --> MariaDB
                     all running on one AWS EC2 instance
```

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/register | Create an account |
| POST | /api/login | Log in, returns a JWT |
| GET | /api/jobs | List my jobs |
| POST | /api/jobs | Add a job |
| PUT | /api/jobs/:id | Update a job |
| DELETE | /api/jobs/:id | Delete a job |

## Run locally

1. Install Node.js and MariaDB/MySQL.
2. Create a database `jobtracker` with two tables:

```sql
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100), email VARCHAR(100) UNIQUE, password VARCHAR(255));
CREATE TABLE jobs (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, company VARCHAR(100) NOT NULL, role VARCHAR(100) NOT NULL, status VARCHAR(20) DEFAULT 'Applied', applied_date DATE, notes VARCHAR(255));
```

3. Install packages and start the server:

```
npm install
DB_USER=your_user DB_PASS=your_password JWT_SECRET=your_secret npm start
```

4. Open http://localhost:3000

## What I learned

Launching and securing an EC2 server, running a Node app as a systemd service, setting up Nginx as a reverse proxy, JWT authentication, and keeping secrets out of the code.
