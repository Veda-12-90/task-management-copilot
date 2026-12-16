# Jira Story

## Story ID
EPMCDMETST-80093

## Project
EPM-CDME-TEST

## Issue Type
Story

## Summary
Add Task Priority Feature for Task Management Application

## Priority
Medium

## Labels
- GitHub-Copilot
- agentic-sdlc

## Description

The Task Management Application currently allows users to create, view, update, and delete tasks. However, users cannot specify the importance of their tasks.

Enhance the application by introducing a priority feature that allows users to assign one of three priority levels (Low, Medium, High) to each task.

The selected priority should be saved in the database and displayed in the task list. If no priority is selected, Low should be assigned by default. The application should validate priority values and ensure that existing task management functionality continues to work without any issues.

## Acceptance Criteria

1. Users can select Low, Medium, or High priority when creating a task.
2. The selected priority must be saved in the database.
3. The task list must display each task's priority.
4. If no priority is selected, Low should be the default.
5. Invalid priority values must be rejected.
6. Existing tasks must continue working without errors.
7. Update relevant project documentation (README and API documentation) to reflect the new feature.