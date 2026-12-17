import ticketService from '../services/ticket.service.js';

export const getTickets = async (req, res) => {
  const tickets = await ticketService.listFor(req.user);
  res.json({ status: 'success', payload: tickets });
};

export const getTicketById = async (req, res) => {
  const ticket = await ticketService.getForUser(req.params.tid, req.user);
  res.json({ status: 'success', payload: ticket });
};
