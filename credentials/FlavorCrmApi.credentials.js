class FlavorCrmApi {
	constructor() {
		this.name = 'flavorCrmApi';
		this.displayName = 'Flavor CRM API';
		this.documentationUrl = '';
		this.properties = [
			{
				displayName: 'Base URL',
				name: 'baseUrl',
				type: 'string',
				default: '',
				placeholder: 'http://flavor.local',
				description: 'Flavor site URL, without a trailing slash',
				required: true,
			},
			{
				displayName: 'n8n Token',
				name: 'apiToken',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description: 'Token from Flavor Settings, Integrations Set Up, n8n Integration. n8n must be turned on and saved before the token is generated.',
				required: true,
			},
		];
		this.authenticate = {
			type: 'generic',
			properties: {},
		};
		this.test = {
			request: {
				baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
				url: '/api/v2/Lead_api/ping',
				method: 'POST',
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
				},
				body: {
					token: '={{$credentials.apiToken}}',
				},
			},
		};
	}
}

module.exports = {
	FlavorCrmApi,
};
