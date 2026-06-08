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

    # Projects
    PROJECT_MANAGE = auto()   # create / edit / delete projects in own group

    # Profile
    PROFILE_EDIT_ANY = auto()

    # CMS page content
    CONTENT_EDIT = auto()     # edit page_content blocks (CIR Head + Admin)

    # Users
    USER_MANAGE = auto()

    # Asset Registry
    ASSET_MANAGE = auto()     # create / edit / delete lab assets

    # Document Registry
    DOCUMENT_UPLOAD = auto()  # register / upload institutional documents
    DOCUMENT_DELETE = auto()  # delete documents (scope-checked for own)

    # Hot Topics
    HOT_TOPIC_POST     = auto()  # create posts in the social feed
    HOT_TOPIC_MODERATE = auto()  # delete any post / comment


_S = frozenset

ROLE_PERMISSIONS: dict[UserRole, frozenset[Permission]] = {
    # Alumni: portal login + own profile edit only
    UserRole.alumni: _S([]),

    # Students: read notices, participate in hot topics
    UserRole.student: _S([
        Permission.NOTICE_READ,
        Permission.HOT_TOPIC_POST,
    ]),

    # Faculty: share resources, post news, read notices, hot topics
    UserRole.faculty: _S([
        Permission.NOTICE_READ,
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,   # scope-checked (own)
        Permission.NEWS_CREATE,
        Permission.NEWS_UPDATE,       # scope-checked (own)
        Permission.HOT_TOPIC_POST,
    ]),

    # Research Group Lead: full group management + hot topics
    UserRole.research_group_lead: _S([
        Permission.NOTICE_READ,
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,   # scope-checked (own)
        Permission.GROUP_UPDATE,      # scope-checked (own group)
        Permission.MEMBER_INVITE,     # scope-checked (own group)
        Permission.MEMBER_REMOVE,     # scope-checked (own group)
        Permission.PROJECT_MANAGE,    # scope-checked (own group)
        Permission.HOT_TOPIC_POST,
    ]),

    # Management Committee: notices + news + resources + document upload
    UserRole.management_committee: _S([
        Permission.NOTICE_READ,
        Permission.NOTICE_CREATE,
        Permission.NOTICE_UPDATE,     # scope-checked (own)
        Permission.NEWS_CREATE,
        Permission.NEWS_UPDATE,       # scope-checked (own)
        Permission.RESOURCE_UPLOAD,
        Permission.RESOURCE_DELETE,   # scope-checked (own)
        Permission.DOCUMENT_UPLOAD,
        Permission.HOT_TOPIC_POST,
    ]),

    # Lab Assistant: notices + both registries + hot topics
    UserRole.lab_assistant: _S([
        Permission.NOTICE_READ,
        Permission.NOTICE_CREATE,
        Permission.NOTICE_UPDATE,     # scope-checked (own)
        Permission.ASSET_MANAGE,
        Permission.DOCUMENT_UPLOAD,
        Permission.DOCUMENT_DELETE,   # scope-checked (own)
        Permission.HOT_TOPIC_POST,
    ]),

    # Moderator: full content management, no member/user management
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
        Permission.PROJECT_MANAGE,
        Permission.DOCUMENT_UPLOAD,
        Permission.DOCUMENT_DELETE,
        Permission.HOT_TOPIC_POST,
        Permission.HOT_TOPIC_MODERATE,
    ]),

    # CIR Head: everything except user account management
    UserRole.cir_head: _S([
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
        Permission.PROJECT_MANAGE,
        Permission.PROFILE_EDIT_ANY,
        Permission.CONTENT_EDIT,
        Permission.ASSET_MANAGE,
        Permission.DOCUMENT_UPLOAD,
        Permission.DOCUMENT_DELETE,
        Permission.HOT_TOPIC_POST,
        Permission.HOT_TOPIC_MODERATE,
    ]),

    # Admin: all permissions
    UserRole.admin: _S([p for p in Permission]),
}

# Roles that bypass scope checks (own-group, own-record restrictions)
ELEVATED_ROLES = frozenset([UserRole.moderator, UserRole.cir_head, UserRole.admin])

# Roles that can edit any content without scope restriction
CONTENT_ADMIN_ROLES = frozenset([UserRole.cir_head, UserRole.admin])


def has_permission(role: UserRole, perm: Permission) -> bool:
    return perm in ROLE_PERMISSIONS.get(role, frozenset())


def assert_permission(role: UserRole, perm: Permission) -> None:
    if not has_permission(role, perm):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")


def assert_group_scope(user, group_id: str) -> None:
    """Elevated roles pass. RG Lead only if it's their own group."""
    if user.role in ELEVATED_ROLES:
        return
    if user.role == UserRole.research_group_lead and user.research_group_id == group_id:
        return
    raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not your group")


def assert_owner_or_elevated(user, owner_id: str) -> None:
    if user.role in ELEVATED_ROLES or user.id == owner_id:
        return
    raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Not your resource")
