require('dotenv').config();
const express = require('express');
const { Octokit } = require('@octokit/rest');

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;

const octokit = new Octokit({
    auth: process.env.GITHUB_TOKEN,
});

const owner = process.env.GITHUB_OWNER;
const repo = process.env.GITHUB_REPO;
const branch = process.env.GITHUB_BRANCH || 'main';

/**
 * Pushes a file to GitHub repository
 * @param {string} path - The path in the repository
 * @param {string} content - The content of the file
 * @param {string} message - Commit message
 */
async function pushFileToGitHub(path, content, message) {
    try {
        // 1. Get the current commit SHA of the branch
        const { data: refData } = await octokit.git.getRef({
            owner,
            repo,
            ref: `heads/${branch}`,
        });
        const currentCommitSha = refData.object.sha;

        // 2. Get the tree SHA of the current commit
        const { data: commitData } = await octokit.git.getCommit({
            owner,
            repo,
            commit_sha: currentCommitSha,
        });
        const treeSha = commitData.tree.sha;

        // 3. Create a new blob for the file content
        const { data: blobData } = await octokit.git.createBlob({
            owner,
            repo,
            content,
            encoding: 'utf-8',
        });

        // 4. Create a new tree with the new blob
        const { data: treeData } = await octokit.git.createTree({
            owner,
            repo,
            base_tree: treeSha,
            tree: [
                {
                    path,
                    mode: '100644', // 100644 for regular file, 100755 for executable, 040000 for subdirectory
                    type: 'blob',
                    sha: blobData.sha,
                },
            ],
        });

        // 5. Create a new commit
        const { data: newCommitData } = await octokit.git.createCommit({
            owner,
            repo,
            message,
            tree: treeData.sha,
            parents: [currentCommitSha],
        });

        // 6. Update the reference (branch) to the new commit
        await octokit.git.updateRef({
            owner,
            repo,
            ref: `heads/${branch}`,
            sha: newCommitData.sha,
        });

        return { success: true, sha: newCommitData.sha };
    } catch (error) {
        console.error('Error pushing to GitHub:', error);
        throw error;
    }
}

app.post('/push', async (req, res) => {
    const { path, content, message } = req.body;

    if (!path || !content || !message) {
        return res.status(400).json({ error: 'Missing required fields: path, content, or message' });
    }

    if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_OWNER || !process.env.GITHUB_REPO) {
        return res.status(500).json({ error: 'GitHub configuration is missing in .env file' });
    }

    try {
        const result = await pushFileToGitHub(path, content, message);
        res.json({ message: 'File pushed successfully', result });
    } catch (error) {
        res.status(500).json({ error: 'Failed to push file to GitHub', details: error.message });
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
    console.log(`Available endpoints:`);
    console.log(`  POST /push - Data: { "path": "test.txt", "content": "Hello World", "message": "Add test.txt" }`);
    console.log(`  GET  /health - Health check`);
});
