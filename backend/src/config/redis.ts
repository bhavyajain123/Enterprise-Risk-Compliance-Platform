import {Redis} from "ioredis";
const redis =new Redis(
    process.env.REDIS_URL || "redis://127.0.0.1:6379",
    {maxRetriesPerRequest:3, commandTimeout:3000, retryStrategy:(times:number)=>{
        return Math.min(times*1000, 5000);
    }}
);
redis.on("connect",()=>{
    console.log("redis connected successful");
});
redis.on("error",(error:Error)=>{
    console.log("redis conected error:", error.message);
});

export default redis;