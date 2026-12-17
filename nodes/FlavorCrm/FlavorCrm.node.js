const { NodeOperationError } = require('n8n-workflow');

const leadOperations = [
	{ name: 'Create', value: 'create', description: 'Create a lead', action: 'Create a lead' },
	{ name: 'Get', value: 'get', description: 'Get a lead', action: 'Get a lead' },
	{ name: 'Update', value: 'update', description: 'Update a lead', action: 'Update a lead' },
	{ name: 'Change Status', value: 'status', description: 'Change the status of a lead', action: 'Change lead status' },
	{ name: 'Delete', value: 'delete', description: 'Permanently delete a lead', action: 'Delete a lead' },
];

function showFor(operation) {
	return { show: { resource: ['lead'], operation: [operation] } };
}

function optionalLeadFields() {
	return [
		{ displayName: 'Email', name: 'email_address', type: 'string', default: '' },
		{ displayName: 'Mobile', name: 'mobile_number', type: 'string', default: '' },
		{ displayName: 'Guardian Name', name: 'guardian_name', type: 'string', default: '' },
		{ displayName: 'Guardian Number', name: 'guardian_number', type: 'string', default: '' },
		{ displayName: 'Secondary Email', name: 'secondary_email_address', type: 'string', default: '' },
		{ displayName: 'Secondary Mobile', name: 'secondary_mobile_number', type: 'string', default: '' },
		{ displayName: 'Address', name: 'address', type: 'string', default: '' },
		{
			displayName: 'Gender',
			name: 'gender',
			type: 'options',
			options: [
				{ name: 'Male', value: 'male' },
				{ name: 'Female', value: 'female' },
			],
			default: 'male',
		},
		{ displayName: 'Date of Birth', name: 'lead_dob', type: 'string', default: '', placeholder: 'YYYY-MM-DD' },
		{ displayName: 'Lead Date', name: 'lead_date', type: 'string', default: '', placeholder: 'YYYY-MM-DD' },
		{
			displayName: 'Status',
			name: 'status',
			type: 'string',
			default: 'New',
			description: 'School status text, such as New, Pending, Converted, Lost Leads, Verified, or Free Trial',
		},
		{ displayName: 'Inquiry Details', name: 'details_inquiry', type: 'string', typeOptions: { rows: 3 }, default: '' },
		{ displayName: 'Source', name: 'source', type: 'string', default: '', description: 'Source name. Flavor creates it when it does not exist yet.' },
		{ displayName: 'Follow-up Action', name: 'follow_up_action', type: 'string', default: '' },
		{ displayName: 'Follow-up Date', name: 'follow_up_date', type: 'string', default: '', placeholder: 'YYYY-MM-DD' },
		{ displayName: 'Assign To User ID', name: 'assign_task_to', type: 'string', default: '' },
		{ displayName: 'Remark', name: 'remark', type: 'string', typeOptions: { rows: 2 }, default: '' },
		{ displayName: 'Referred By', name: 'referred_by', type: 'string', default: '' },
	];
}

function apiErrorMessage(error) {
	const candidates = [
		error && error.response && error.response.body,
		error && error.cause && error.cause.response && error.cause.response.body,
		error && error.description,
		error && error.message,
	];

	for (const candidate of candidates) {
		if (!candidate) {
			continue;
		}
		if (typeof candidate === 'object' && candidate.message) {
			return String(candidate.message);
		}
		if (typeof candidate === 'string') {
			try {
				const parsed = JSON.parse(candidate);
				if (parsed && parsed.message) {
					return String(parsed.message);
				}
			} catch (parseError) {
				return candidate;
			}
		}
	}

	return 'Flavor CRM request failed.';
}

class FlavorCrm {
	constructor() {
		this.description = {
			displayName: 'Flavor CRM',
			name: 'flavorCrm',
			icon: 'file:flavor.png',
			group: ['transform'],
			version: 1,
			subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
			description: 'Create, get, update, change status, and delete Flavor CRM leads',
			defaults: {
				name: 'Flavor CRM',
			},
			inputs: ['main'],
			outputs: ['main'],
			credentials: [
				{
					name: 'flavorCrmApi',
					required: true,
				},
			],
			properties: [
				{
					displayName: 'Resource',
					name: 'resource',
					type: 'options',
					noDataExpression: true,
					options: [{ name: 'Lead', value: 'lead' }],
					default: 'lead',
				},
				{
					displayName: 'Operation',
					name: 'operation',
					type: 'options',
					noDataExpression: true,
					displayOptions: { show: { resource: ['lead'] } },
					options: leadOperations,
					default: 'create',
				},
				{
					displayName: 'Branch ID',
					name: 'branchId',
					type: 'string',
					required: true,
					default: '',
					displayOptions: showFor('create'),
					description: 'Branch ID for this school. Separate multiple IDs with commas.',
				},
				{
					displayName: 'Lead Name',
					name: 'leadName',
					type: 'string',
					required: true,
					default: '',
					displayOptions: showFor('create'),
				},
				{
					displayName: 'Lead ID',
					name: 'leadId',
					type: 'string',
					required: true,
					default: '',
					displayOptions: {
						show: {
							resource: ['lead'],
							operation: ['get', 'update', 'status', 'delete'],
						},
					},
				},
				{
					displayName: 'Status',
					name: 'status',
					type: 'string',
					required: true,
					default: '',
					displayOptions: showFor('status'),
					description: 'Status text used by the school, such as New, Pending, Converted, Lost Leads, Verified, or Free Trial',
				},
				{
					displayName: 'Additional Fields',
					name: 'additionalFields',
					type: 'collection',
					placeholder: 'Add Field',
					default: {},
					displayOptions: showFor('create'),
					options: optionalLeadFields(),
				},
				{
					displayName: 'Update Fields',
					name: 'updateFields',
					type: 'collection',
					placeholder: 'Add Field',
					default: {},
					displayOptions: showFor('update'),
					options: [
						{ displayName: 'Lead Name', name: 'lead_name', type: 'string', default: '' },
						{ displayName: 'Branch ID', name: 'branch_id', type: 'string', default: '' },
						...optionalLeadFields().filter((field) => field.name !== 'status'),
					],
				},
			],
		};
	}

	async execute() {
		const items = this.getInputData();
		const returnData = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const data = await this.requestLead(itemIndex);
				returnData.push({
					json: data,
					pairedItem: { item: itemIndex },
				});
			} catch (error) {
				if (typeof this.continueOnFail === 'function' && this.continueOnFail()) {
					returnData.push({
						json: { success: false, message: apiErrorMessage(error) },
						pairedItem: { item: itemIndex },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw error;
				}
				throw new NodeOperationError(this.getNode(), apiErrorMessage(error), { itemIndex });
			}
		}

		return [returnData];
	}

	async requestLead(itemIndex) {
		const credentials = await this.getCredentials('flavorCrmApi');
		const baseUrl = String(credentials.baseUrl || '').replace(/\/+$/, '');
		const token = String(credentials.apiToken || '').trim();
		if (baseUrl === '' || token === '') {
			throw new NodeOperationError(this.getNode(), 'Flavor CRM base URL and n8n token are required.', { itemIndex });
		}

		const operation = this.getNodeParameter('operation', itemIndex);
		const body = { token };

		if (operation === 'create') {
			body.branch_id = this.getNodeParameter('branchId', itemIndex);
			body.lead_name = this.getNodeParameter('leadName', itemIndex);
			Object.assign(body, this.getNodeParameter('additionalFields', itemIndex, {}));
		} else {
			body.lead_id = this.getNodeParameter('leadId', itemIndex);
			if (operation === 'status') {
				body.status = this.getNodeParameter('status', itemIndex);
			}
			if (operation === 'update') {
				Object.assign(body, this.getNodeParameter('updateFields', itemIndex, {}));
			}
		}

		let response;
		try {
			response = await this.helpers.httpRequest({
				method: 'POST',
				url: `${baseUrl}/api/v2/Lead_api/${operation}`,
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
				},
				body,
				json: true,
			});
		} catch (error) {
			throw new NodeOperationError(this.getNode(), apiErrorMessage(error), { itemIndex });
		}

		if (!response || response.status === false) {
			throw new NodeOperationError(
				this.getNode(),
				(response && response.message) || 'Flavor CRM request failed.',
				{ itemIndex },
			);
		}

		const data = response.data && typeof response.data === 'object' ? response.data : {};
		return Object.assign({ success: true, message: response.message || '' }, data);
	}
}

module.exports = {
	FlavorCrm,
};
