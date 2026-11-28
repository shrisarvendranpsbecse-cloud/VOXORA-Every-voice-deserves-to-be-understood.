import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const socialRouter = Router();

// Search users by displayName
socialRouter.get('/users/search', async (req, res) => {
  try {
    const q = (req.query.q as string) || '';
    const users = await prisma.user.findMany({
      where: q ? { displayName: { contains: q } } : undefined,
      take: 20,
      orderBy: { createdAt: 'desc' },
    });
    return res.json(users);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Send friend request
socialRouter.post('/friends/request', async (req, res) => {
  try {
    const { senderId, receiverId } = req.body;
    if (!senderId || !receiverId || senderId === receiverId) {
      return res.status(400).json({ error: 'Valid senderId and receiverId are required' });
    }
    const existing = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });
    if (existing) return res.json(existing);

    const reqRecord = await prisma.friendRequest.create({
      data: { id: uuidv4(), senderId, receiverId, status: 'pending' },
    });
    await prisma.notification.create({
      data: {
        id: uuidv4(),
        userId: receiverId,
        type: 'friend_request',
        message: 'You received a new friend request.',
      },
    });
    return res.json(reqRecord);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Accept or reject friend request
socialRouter.patch('/friends/:id', async (req, res) => {
  try {
    const { status } = req.body; // accepted | rejected
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'status must be accepted or rejected' });
    }
    const updated = await prisma.friendRequest.update({
      where: { id: req.params.id },
      data: { status },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get friends & pending requests for a user
socialRouter.get('/friends/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const all = await prisma.friendRequest.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(all);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Remove friend / cancel request
socialRouter.delete('/friends/:id', async (req, res) => {
  try {
    await prisma.friendRequest.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Create study group
socialRouter.post('/groups', async (req, res) => {
  try {
    const { name, creatorId } = req.body;
    if (!name || !creatorId) return res.status(400).json({ error: 'name and creatorId required' });
    const group = await prisma.studyGroup.create({
      data: { id: uuidv4(), name, creatorId },
    });
    await prisma.studyGroupMember.create({
      data: { id: uuidv4(), groupId: group.id, userId: creatorId, role: 'admin', status: 'accepted' },
    });
    return res.json(group);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get study groups for a user
socialRouter.get('/groups/user/:userId', async (req, res) => {
  try {
    const memberships = await prisma.studyGroupMember.findMany({
      where: { userId: req.params.userId },
    });
    const groupIds = memberships.map(m => m.groupId);
    const groups = await prisma.studyGroup.findMany({
      where: { id: { in: groupIds } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ groups, memberships });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Invite member to study group
socialRouter.post('/groups/:id/invite', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const member = await prisma.studyGroupMember.create({
      data: { id: uuidv4(), groupId: req.params.id, userId, role: 'member', status: 'invited' },
    });
    await prisma.notification.create({
      data: { id: uuidv4(), userId, type: 'group_invite', message: 'You were invited to a study group.' },
    });
    return res.json(member);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Accept/reject group invite
socialRouter.patch('/groups/member/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await prisma.studyGroupMember.update({
      where: { id: req.params.id },
      data: { status },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Share a permitted note or recording
socialRouter.post('/share', async (req, res) => {
  try {
    const { resourceType, resourceId, ownerId, targetUserId, targetGroupId } = req.body;
    if (!resourceType || !resourceId || !ownerId || (!targetUserId && !targetGroupId)) {
      return res.status(400).json({ error: 'resourceType, resourceId, ownerId, and targetUserId or targetGroupId required' });
    }
    const shared = await prisma.sharedResource.create({
      data: {
        id: uuidv4(),
        resourceType,
        resourceId,
        ownerId,
        targetUserId: targetUserId || null,
        targetGroupId: targetGroupId || null,
      },
    });
    if (targetUserId) {
      await prisma.notification.create({
        data: { id: uuidv4(), userId: targetUserId, type: 'shared', message: `A ${resourceType} was shared with you.` },
      });
    }
    return res.json(shared);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get resources shared with a user
socialRouter.get('/shared/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const memberships = await prisma.studyGroupMember.findMany({
      where: { userId, status: 'accepted' },
    });
    const groupIds = memberships.map(m => m.groupId);
    const shared = await prisma.sharedResource.findMany({
      where: {
        OR: [
          { targetUserId: userId },
          ...(groupIds.length > 0 ? [{ targetGroupId: { in: groupIds } }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(shared);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Notifications
socialRouter.get('/notifications/:userId', async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.params.userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return res.json(notifications);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
