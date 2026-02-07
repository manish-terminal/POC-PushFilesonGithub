# GitHub Push Backend (Node.js)

A simple Node.js backend to push files to a GitHub repository using the GitHub REST API.

## Features

- Push new files to a repository.
- Update existing files.
- Handles empty repositories (automatically creates the first commit/branch).
- Health check endpoint.

## Prerequisites

- [Node.js](https://nodejs.org/) installed.
- A GitHub repository.
- A GitHub Personal Access Token (PAT).

### Token Permissions

- **Classic Token**: `repo` scope.
- **Fine-grained Token**: **Read & Write** access to **Contents** for the target repository.

## Setup

1. **Clone/Copy the project** to your local machine.
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables**:
   Create a `.env` file in the root directory (you can use `.env.example` as a template):
   ```env
   GITHUB_TOKEN=your_personal_access_token
   GITHUB_OWNER=your_github_username
   GITHUB_REPO=your_repository_name
   GITHUB_BRANCH=main
   PORT=3000
   ```

## Running the Server

Start the server using:
```bash
node index.js
```
The server will be available at `http://localhost:3000`.

## API Documentation

### 1. Push File
Pushes a file to the configured GitHub repository.

- **URL**: `/push`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Body**:
  ```json
  {
    "path": "folder/filename.ext",
    "content": "File content goes here",
    "message": "Commit message"
  }
  ```

**Example using `curl`**:
```bash
curl -X POST http://localhost:3000/push \
  -H "Content-Type: application/json" \
  -d '{
    "path": "test.txt",
    "content": "Hello World from Node.js!",
    "message": "feat: add test.txt"
  }'
```

### 2. Health Check
Checks if the server is running.

- **URL**: `/health`
- **Method**: `GET`

## How it Works

The backend uses the `@octokit/rest` library to interact with the GitHub API. It uses the `repos.createOrUpdateFileContents` endpoint, which handles the complex logic of:
1. Checking if the file exists.
2. Creating a new blob and commit if it's a new file.
3. Updating the file if a `sha` is provided.
4. Handling the initial commit in an empty repository.
