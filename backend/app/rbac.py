from enum import StrEnum, auto
from fastapi import HTTPException, status
from app.models.user import UserRole


class Permission(StrEnum):
    # Notices
    NOTICE_READ    = auto()
    NOTICE_CREATE  = auto()
    NOTICE_UPDATE  = auto()
    NOTICE_DELETE  = auto()

    # News
    NEWS_CREATE    = auto()
    NEWS_UPDATE    = auto()
    NEWS_DELETE    = auto()

    # Research Groups
    GROUP_UPDATE   = auto()

    # Members
    MEMBER_INVITE  = auto()
    MEMBER_REMOVE  = auto()
    MEMBER_PROMOTE = auto()

    # Resources / Files
    RESOURCE_UPLOAD = auto()
    RESOURCE_DELETE = auto()

    # Profile
    PROFILE_EDIT_ANY = auto()

    # Users
    USER_MANAGE = auto()


_S = frozenset

ROLE_PERMISSIONS: dict[UserRole, frozenset[Permission]] = {
    UserRole.student: _S([
        Permission.NOTICE_READ,
    ]),
    UserRole.research_group_lead: _S([
        Permission.NOTICE_READ,
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,   # scope-checked in router (own only)
        Permission.GROUP_UPDATE,      # scope-checked in router (own group only)
        Permission.MEMBER_INVITE,     # scope-checked in router (own group only)
    ]),
    UserRole.management_committee: _S([
        Permission.NOTICE_READ,
        Permission.NOTICE_CREATE,
        Permission.NOTICE_UPDATE,     # scope-checked (own)
        Permission.NEWS_CREATE,
        Permission.NEWS_UPDATE,       # scope-checked (own)
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,   # scope-checked (own)
    ]),
    UserRole.moderator: _S([
        Permission.NOTICE_READ,
        Permission.NOTICE_CREATE,
        Permission.NOTICE_UPDATE,
        Permission.NOTICE_DELETE,
        Permission.NEWS_CREATE,
        Permission.NEWS_UPDATE,
        Permission.NEWS_DELETE,
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,
        Permission.GROUP_UPDATE,
    ]),
    UserRole.president: _S([
        Permission.NOTICE_READ,
        Permission.NOTICE_CREATE,
        Permission.NOTICE_UPDATE,
        Permission.NOTICE_DELETE,
        Permission.NEWS_CREATE,
        Permission.NEWS_UPDATE,
        Permission.NEWS_DELETE,
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,
        Permission.GROUP_UPDATE,
        Permission.MEMBER_INVITE,
        Permission.MEMBER_REMOVE,
        Permission.MEMBER_PROMOTE,
    ]),
    UserRole.admin: _S([p for p in Permission]),  # all permissions
}

# Roles that bypass scope checks (own-group, own-record restrictions)
ELEVATED_ROLES = frozenset([UserRole.moderator, UserRole.president, UserRole.admin])


def has_permission(role: UserRole, perm: Permission) -> bool:
    return perm in ROLE_PERMISSIONS.get(role, frozenset())


def assert_permission(role: UserRole, perm: Permission) -> None:
    if not has_permission(role, perm):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")


def assert_group_scope(user, group_id: str) -> None:
    """Elevated roles pass. RG lead only if it's their own group."""
    if user.role in ELEVATED_ROLES:
        return
    if user.role == UserRole.research_group_lead and user.research_group_id == group_id:
        return
    raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not your group")


def assert_owner_or_elevated(user, owner_id: str) -> None:
    if user.role in ELEVATED_ROLES or user.id == owner_id:
        return
    raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not your resource")
