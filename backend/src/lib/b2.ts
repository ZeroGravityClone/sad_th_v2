import { AwsClient } from "aws4fetch";

export function getB2Client(
  keyId: string,
  applicationKey: string
): AwsClient {
  return new AwsClient({
    accessKeyId: keyId,
    secretAccessKey: applicationKey,
    service: "s3",
  });
}

export async function uploadToB2(
  client: AwsClient,
  endpoint: string,
  bucketName: string,
  key: string,
  data: ArrayBuffer | Uint8Array,
  contentType: string
): Promise<void> {
  const url = `https://${endpoint}/${bucketName}/${key}`;
  const res = await client.fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
    },
    body: data,
  });
  if (!res.ok) {
    throw new Error(`Error al subir archivo a Backblaze B2: ${res.status}`);
  }
}

export async function deleteFromB2(
  client: AwsClient,
  endpoint: string,
  bucketName: string,
  key: string
): Promise<void> {
  const url = `https://${endpoint}/${bucketName}/${key}`;
  const res = await client.fetch(url, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Error al eliminar archivo de Backblaze B2: ${res.status}`);
  }
}

export async function getSignedDownloadUrl(
  client: AwsClient,
  endpoint: string,
  bucketName: string,
  key: string
): Promise<string> {
  const url = new URL(`https://${endpoint}/${bucketName}/${key}`);
  const signedRequest = await client.sign(url, {
    method: "GET",
    aws: {
      signQuery: true,
    },
  });
  return signedRequest.url;
}