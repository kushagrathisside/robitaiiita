import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.project import Project, ProjectMember
from app.models.user import User
from app.rbac import Permission, assert_group_scope
from app.schemas.project import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
async def list_projects(
    db: DB,
    _: ActiveUser,
    research_group_id: Annotated[str, Query()],
):
    result = await db.execute(
        select(Project)
        .where(Project.research_group_id == research_group_id)
        .order_by(Project.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    body: ProjectCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.PROJECT_MANAGE)],
):
    group_id = body.research_group_id or current_user.research_group_id
    if not group_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="No research group specified")
    assert_group_scope(current_user, group_id)

    project = Project(
        id=str(uuid.uuid4()),
        research_group_id=group_id,
        name=body.name,
        description=body.description,
        status=body.status,
        created_by_id=current_user.id,
    )
    db.add(project)
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="project.create", target_type="project", target_id=project.id,
                     detail={"name": body.name, "group_id": group_id})
    await db.commit()
    await db.refresh(project)
    return project


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: str,
    body: ProjectUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.PROJECT_MANAGE)],
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found")
    assert_group_scope(current_user, project.research_group_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(project, key, value)
    await db.commit()
    await db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.PROJECT_MANAGE)],
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found")
    assert_group_scope(current_user, project.research_group_id)
    await db.delete(project)
    await db.commit()


@router.post("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def add_project_member(
    project_id: str,
    user_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.PROJECT_MANAGE)],
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found")
    assert_group_scope(current_user, project.research_group_id)
    existing = await db.get(ProjectMember, (project_id, user_id))
    if not existing:
        db.add(ProjectMember(project_id=project_id, user_id=user_id))
        await db.commit()


@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_project_member(
    project_id: str,
    user_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.PROJECT_MANAGE)],
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found")
    assert_group_scope(current_user, project.research_group_id)
    pm = await db.get(ProjectMember, (project_id, user_id))
    if pm:
        await db.delete(pm)
        await db.commit()
