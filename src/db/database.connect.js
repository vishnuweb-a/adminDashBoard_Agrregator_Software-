import connection from  './db.js'




export const userDb = connection.useDb('authentication', { useCache: true })



export const adminDb = connection.useDb('admin_data', { useCache: true })